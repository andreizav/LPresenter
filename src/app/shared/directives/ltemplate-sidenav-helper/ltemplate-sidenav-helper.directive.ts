import {
  Directive,
  OnInit,
  OnDestroy,
  HostBinding,
  Input,
  HostListener
} from "@angular/core";
// import { takeUntil } from "rxjs/operators";
import { Subject } from "rxjs";
// import { MatchMediaService } from "app/shared/services/match-media.service";
import { LtemplateSidenavHelperService } from "./ltemplate-sidenav-helper.service";
import { MatSidenav } from "@angular/material/sidenav";
// import { MediaObserver } from "@angular/flex-layout";

@Directive({
    selector: "[LtemplateSidenavHelper]",
    standalone: false
})
export class LtemplateSidenavHelperDirective implements OnInit, OnDestroy {
  @HostBinding("class.is-open")
  isOpen: boolean;

  @Input("LtemplateSidenavHelper")
  id: string;

  @Input("isOpen")
  isOpenBreakpoint: string;

  private unsubscribeAll: Subject<any>;

  constructor(
    // private matchMediaService: MatchMediaService,
    private LtemplateSidenavHelperService: LtemplateSidenavHelperService,
    private matSidenav: MatSidenav,
    // private mediaObserver: MediaObserver
  ) {
    // Set the default value
    this.isOpen = true;

    this.unsubscribeAll = new Subject();
  }

  ngOnInit(): void {
    this.LtemplateSidenavHelperService.setSidenav(this.id, this.matSidenav);

    // if (this.mediaObserver.isActive(this.isOpenBreakpoint)) {
    //   this.isOpen = true;
    //   this.matSidenav.mode = "side";
    //   this.matSidenav.toggle(true);
    // } else {
    //   this.isOpen = false;
    //   this.matSidenav.mode = "over";
    //   this.matSidenav.toggle(false);
    // }

    // this.matchMediaService.onMediaChange
    //   .pipe(takeUntil(this.unsubscribeAll))
    //   .subscribe(() => {
    //     if (this.mediaObserver.isActive(this.isOpenBreakpoint)) {
    //       this.isOpen = true;
    //       this.matSidenav.mode = "side";
    //       this.matSidenav.toggle(true);
    //     } else {
    //       this.isOpen = false;
    //       this.matSidenav.mode = "over";
    //       this.matSidenav.toggle(false);
    //     }
    //   });
  }

  ngOnDestroy(): void {
    this.unsubscribeAll.next(1);
    this.unsubscribeAll.complete();
  }
}

@Directive({
    selector: "[LtemplateSidenavToggler]",
    standalone: false
})
export class LtemplateSidenavTogglerDirective {
  @Input("LtemplateSidenavToggler")
  public id: any;

  constructor(private LtemplateSidenavHelperService: LtemplateSidenavHelperService) {}

  @HostListener("click")
  onClick() {
    // console.log(this.LtemplateSidenavHelperService.getSidenav(this.id))
    this.LtemplateSidenavHelperService.getSidenav(this.id).toggle();
  }
}
