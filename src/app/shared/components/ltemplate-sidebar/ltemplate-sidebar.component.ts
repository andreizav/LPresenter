import {
  Component,
  OnInit,
  Input,
  HostBinding,
  OnDestroy,
  HostListener,
  Directive,
  Renderer2,
  ElementRef,
  ChangeDetectorRef
} from "@angular/core";
// import { MatchMediaService } from "app/shared/services/match-media.service";
// import { MediaObserver } from "@angular/flex-layout";
import { Subject } from "rxjs";
import { takeUntil } from "rxjs/operators";
import { LtemplateSidebarHelperService } from "./ltemplate-sidebar-helper.service";
import { BreakpointObserver } from "@angular/cdk/layout";

@Component({
  selector: "ltemplate-sidebar",
  templateUrl: "./ltemplate-sidebar.component.html",
  styleUrls: ["./ltemplate-sidebar.component.scss"],
  standalone: true
})
export class LtemplateSidebarComponent implements OnInit, OnDestroy {
  // Name
  @Input()
  name: string;

  // right
  @Input()
  @HostBinding("class.position-right")
  right: boolean;

  // Open
  @HostBinding("class.open")
  @Input()
  opened: boolean;

  @HostBinding("class.sidebar-locked-open")
  sidebarLockedOpen: boolean;

  //mode
  @HostBinding("class.is-over")
  isOver: boolean;
  isMobile: boolean;
  private backdrop: HTMLElement | null = null;

  private lockedBreakpoint = "(min-width: 960px)";
  private unsubscribeAll: Subject<any>;

  constructor(
    // private matchMediaService: MatchMediaService,
    // private mediaObserver: MediaObserver,
    private sidebarHelperService: LtemplateSidebarHelperService,
    private _renderer: Renderer2,
    private _elementRef: ElementRef,
    private cdr: ChangeDetectorRef,
    private breakpointObserver: BreakpointObserver
  ) {
    this.unsubscribeAll = new Subject();
    this.isMobile = false;
  }

  ngOnInit() {
    this.sidebarHelperService.setSidebar(this.name, this);
    this.breakpointObserver
      .observe(this.lockedBreakpoint)
      .pipe(takeUntil(this.unsubscribeAll))
      .subscribe((state: any) => {
        this.isMobile = !state.matches;
        // this.sidebarLockedOpen = state.matches;
        this.opened = state.matches;
      });
  }

  open() {
    this.opened = true;
    if (!this.sidebarLockedOpen && !this.backdrop) {
      this.showBackdrop();
    }
  }

  close() {
    this.opened = false;
    this.hideBackdrop();
  }

  toggle() {
    if (this.opened) {
      this.close();
    } else {
      this.open();
    }
  }

  showBackdrop() {
    if (!this.isMobile) {
      return;
    }
    const backdrop: HTMLElement = this._renderer.createElement("div");
    backdrop.classList.add("ltemplate-sidebar-overlay");

    this._renderer.appendChild(
      this._elementRef.nativeElement.parentElement,
      backdrop
    );

    // Close sidebar onclick
    backdrop.addEventListener("click", () => {
      this.close();
    });

    this.backdrop = backdrop;
    this.cdr.markForCheck();
  }

  hideBackdrop() {
    if (this.backdrop && this.backdrop.parentNode) {
      this.backdrop.parentNode.removeChild(this.backdrop);
      this.backdrop = null;
    }

    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    this.unsubscribeAll.next(1);
    this.unsubscribeAll.complete();
    this.sidebarHelperService.removeSidebar(this.name);
  }
}

@Directive({
  selector: "[LtemplateSidebarToggler]",
  standalone: true
})
export class LtemplateSidebarTogglerDirective {
  @Input("LtemplateSidebarToggler")
  public id: any;

  constructor(private LtemplateSidebarHelperService: LtemplateSidebarHelperService) { }

  @HostListener("click")
  onClick() {
    this.LtemplateSidebarHelperService.getSidebar(this.id).toggle();
  }
}
