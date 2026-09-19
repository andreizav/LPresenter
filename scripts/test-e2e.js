const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const os = require('os');

function findChrome() {
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  const puppeteerBase = path.join(os.homedir(), '.cache/puppeteer/chrome');
  if (fs.existsSync(puppeteerBase)) {
    try {
      const versions = fs.readdirSync(puppeteerBase);
      for (const ver of versions) {
        const candidateArm = path.join(
          puppeteerBase,
          ver,
          'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
        );
        if (fs.existsSync(candidateArm)) return candidateArm;

        const candidateX64 = path.join(
          puppeteerBase,
          ver,
          'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
        );
        if (fs.existsSync(candidateX64)) return candidateX64;
      }
    } catch (e) {}
  }
  const systemCandidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser'
  ];
  for (const c of systemCandidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Chrome executable not found. Set CHROME_BIN environment variable.');
}

const CHROME_PATH = findChrome();
const BASE_URL = process.env.BASE_URL || 'http://localhost:4200';

const routesToVerify = [
  // Dashboards
  { section: 'Dashboard', name: 'Analytics Dashboard', path: '/dashboard/analytics' },
  { section: 'Dashboard', name: 'Learning Management', path: '/dashboard/learning-management' },
  { section: 'Dashboard', name: 'Analytics Alt', path: '/dashboard/analytics-alt' },
  { section: 'Dashboard', name: 'Cryptocurrency Dashboard', path: '/dashboard/crypto' },

  // Apps & Features
  { section: 'Apps', name: 'Chat Application', path: '/chat' },
  { section: 'Apps', name: 'Inbox Mail', path: '/inbox' },
  { section: 'Apps', name: 'Calendar', path: '/calendar' },
  { section: 'Apps', name: 'Todo List', path: '/todo/list' },
  { section: 'Apps', name: 'Shop Products', path: '/shop' },
  { section: 'Apps', name: 'Shop Cart', path: '/shop/cart' },
  { section: 'Apps', name: 'Shop Checkout', path: '/shop/checkout' },
  { section: 'Apps', name: 'Invoice List', path: '/invoice/list' },
  { section: 'Apps', name: 'Orders List', path: '/orders' },
  { section: 'Apps', name: 'Order Details', path: '/orders/101' },
  { section: 'Apps', name: 'Order Costs', path: '/orders/101/costs' },

  // Tables & CRUD
  { section: 'Tables', name: 'Material Table', path: '/tables/mat-table' },
  { section: 'Tables', name: 'CRUD Ngx Table', path: '/cruds/ngx-table' },
  { section: 'Tables', name: 'Table Variations', path: '/material/table' },

  // Profile
  { section: 'Profile', name: 'Profile Overview', path: '/profile/overview' },
  { section: 'Profile', name: 'Profile Settings', path: '/profile/settings' },
  { section: 'Profile', name: 'Profile Blank', path: '/profile/blank' },

  // Forms
  { section: 'Forms', name: 'Basic Forms', path: '/forms/basic' },
  { section: 'Forms', name: 'Rich Text Editor', path: '/forms/editor' },
  { section: 'Forms', name: 'Form Wizard', path: '/forms/wizard' },

  // Charts
  { section: 'Charts', name: 'Chart.js (ng2-charts)', path: '/charts' },
  { section: 'Charts', name: 'ECharts Pie', path: '/chart/pie' },
  { section: 'Charts', name: 'ECharts Bar', path: '/chart/bar' },
  { section: 'Charts', name: 'ECharts Radar', path: '/chart/radar' },
  { section: 'Charts', name: 'ECharts Heatmap', path: '/chart/heatmap' },

  // Dialogs
  { section: 'Dialogs', name: 'Confirm Dialog', path: '/dialogs/confirm' },
  { section: 'Dialogs', name: 'Loader Dialog', path: '/dialogs/loader' },

  // Material Components
  { section: 'Material', name: 'Autocomplete', path: '/material/autocomplete' },
  { section: 'Material', name: 'Checkbox', path: '/material/checkbox' },
  { section: 'Material', name: 'Datepicker', path: '/material/datepicker' },
  { section: 'Material', name: 'Form Field', path: '/material/form-field' },
  { section: 'Material', name: 'Input Field', path: '/material/input-field' },
  { section: 'Material', name: 'Radio Button', path: '/material/radio-button' },
  { section: 'Material', name: 'Select', path: '/material/select' },
  { section: 'Material', name: 'Slider', path: '/material/slider' },
  { section: 'Material', name: 'Slide Toggle', path: '/material/slider-toggle' },
  { section: 'Material', name: 'Menu', path: '/material/menu' },
  { section: 'Material', name: 'Sidenav', path: '/material/sidenav' },
  { section: 'Material', name: 'Toolbar', path: '/material/toolbar' },
  { section: 'Material', name: 'Card', path: '/material/card' },
  { section: 'Material', name: 'Divider', path: '/material/divider' },
  { section: 'Material', name: 'Expansion Panel', path: '/material/expansion-panel' },
  { section: 'Material', name: 'Grid List', path: '/material/grid' },
  { section: 'Material', name: 'List', path: '/material/list' },
  { section: 'Material', name: 'Stepper', path: '/material/stepper' },
  { section: 'Material', name: 'Tabs', path: '/material/tab-group' },
  { section: 'Material', name: 'Tree', path: '/material/tree' },
  { section: 'Material', name: 'Buttons', path: '/material/buttons' },
  { section: 'Material', name: 'Button Toggle', path: '/material/button-toggle' },
  { section: 'Material', name: 'Badge', path: '/material/badge' },
  { section: 'Material', name: 'Chips', path: '/material/chips' },
  { section: 'Material', name: 'Icons', path: '/material/icons' },
  { section: 'Material', name: 'Progress Spinner', path: '/material/progress-spinner' },
  { section: 'Material', name: 'Progress Bar', path: '/material/progress-bar' },
  { section: 'Material', name: 'Bottom Sheet', path: '/material/bottom-sheet' },
  { section: 'Material', name: 'Dialog', path: '/material/dialog' },
  { section: 'Material', name: 'Snackbar', path: '/material/snackbar' },
  { section: 'Material', name: 'Tooltip', path: '/material/tooltip' },
  { section: 'Material', name: 'Paginator', path: '/material/paginator' },
  { section: 'Material', name: 'Sort Header', path: '/material/sort-header' },

  // Layouts & Utilities
  { section: 'Layouts', name: 'Left Sidebar Card', path: '/page-layouts/left-sidebar-card' },
  { section: 'Layouts', name: 'Full Width Card', path: '/page-layouts/full-width-card' },
  { section: 'Utilities', name: 'Colors', path: '/utilities/color' },
  { section: 'Utilities', name: 'Typography', path: '/utilities/typography' },

  // Others
  { section: 'Others', name: 'Gallery', path: '/others/gallery' },
  { section: 'Others', name: 'Pricing Plans', path: '/others/pricing' },
  { section: 'Others', name: 'User Management', path: '/others/users' },
  { section: 'Others', name: 'Blank Page', path: '/others/blank' },
  { section: 'Others', name: 'Nested Level 1', path: '/others/n1' },
  { section: 'Others', name: 'Nested Level 2', path: '/others/n1/n2' },
  { section: 'Others', name: 'Nested Level 3', path: '/others/n1/n3' },

  // Sessions
  { section: 'Sessions', name: 'Sign In', path: '/sessions/signin' },
  { section: 'Sessions', name: 'Sign Up', path: '/sessions/signup' },
  { section: 'Sessions', name: 'Forgot Password', path: '/sessions/forgot-password' },
  { section: 'Sessions', name: 'Lockscreen', path: '/sessions/lockscreen' },
  { section: 'Sessions', name: '404 Page', path: '/sessions/404' }
];

async function testFavicons(page) {
  console.log('\n🔍 [Favicon Assets Verification]');
  const faviconUrls = [
    `${BASE_URL}/favicon.ico?v=3`,
    `${BASE_URL}/assets/images/favicon.svg?v=3`,
    `${BASE_URL}/assets/images/favicon-32x32.png?v=3`,
    `${BASE_URL}/assets/images/favicon-16x16.png?v=3`,
    `${BASE_URL}/assets/images/apple-touch-icon.png?v=3`
  ];

  let passed = 0;
  for (const url of faviconUrls) {
    try {
      const resp = await page.goto(url);
      const status = resp.status();
      const ct = resp.headers()['content-type'] || '';
      const ok = status === 200;
      if (ok) passed++;
      console.log(`  ${ok ? '✔' : '✖'} ${url} -> Status ${status} (${ct})`);
    } catch (e) {
      console.log(`  ✖ ${url} -> Error: ${e.message}`);
    }
  }
  return passed === faviconUrls.length;
}

async function testDropdownsAndOverlays(page) {
  console.log('\n🔍 [Dropdowns & Overlay Verification]');
  let passed = 0;
  const total = 4;

  // Sign in
  await page.goto(`${BASE_URL}/sessions/signin`, { waitUntil: 'networkidle2' });
  await page.evaluate(() => {
    window.localStorage.setItem("JWT_TOKEN", JSON.stringify("jwt-token-demo"));
    window.localStorage.setItem("Ltemplate_USER", JSON.stringify({
      displayName: "Watson Joyce",
      email: "watson@example.com",
      role: "SA"
    }));
  });

  await page.goto(`${BASE_URL}/dashboard/analytics`, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));

  // 1. Language Dropdown
  try {
    const topButtons = await page.$$('.topbar button');
    if (topButtons.length > 1) {
      await topButtons[1].click();
      await new Promise(r => setTimeout(r, 400));
      const panel = await page.$('.mat-mdc-menu-panel, .mat-menu-panel');
      const opacity = panel ? await page.evaluate(el => window.getComputedStyle(el).opacity, panel) : null;
      if (panel && opacity === '1') {
        passed++;
        console.log(`  ✔ Topbar Language Dropdown: Solid background, opacity=${opacity}`);
      }
      await page.click('body', { offset: { x: 10, y: 10 } });
      await new Promise(r => setTimeout(r, 300));
    }
  } catch (e) {
    console.log(`  ✖ Language Dropdown: ${e.message}`);
  }

  // 2. Account Dropdown
  try {
    const topButtons = await page.$$('.topbar button');
    if (topButtons.length > 3) {
      const lastBtn = topButtons[topButtons.length - 1];
      await lastBtn.click();
      await new Promise(r => setTimeout(r, 400));
      const panel = await page.$('.mat-mdc-menu-panel, .mat-menu-panel');
      const opacity = panel ? await page.evaluate(el => window.getComputedStyle(el).opacity, panel) : null;
      if (panel && opacity === '1') {
        passed++;
        console.log(`  ✔ Topbar Account Dropdown: Solid background, opacity=${opacity}`);
      }
      await page.click('body', { offset: { x: 10, y: 10 } });
      await new Promise(r => setTimeout(r, 300));
    }
  } catch (e) {
    console.log(`  ✖ Account Dropdown: ${e.message}`);
  }

  // 3. Notifications Drawer
  try {
    const topButtons = await page.$$('.topbar button');
    for (const b of topButtons) {
      const text = await (await b.getProperty('innerText')).jsonValue();
      if (text.includes('notifications')) {
        await b.click();
        break;
      }
    }
    await new Promise(r => setTimeout(r, 600));
    const notifPanel = await page.$('mat-sidenav.mat-drawer-opened');
    if (notifPanel) {
      const bg = await page.evaluate(el => window.getComputedStyle(el).backgroundColor, notifPanel);
      if (bg === 'rgb(255, 255, 255)') {
        passed++;
        console.log(`  ✔ Notifications Drawer: Opened, solid bg=${bg}`);
      }
    }
    await page.click('body', { offset: { x: 10, y: 10 } });
    await new Promise(r => setTimeout(r, 300));
  } catch (e) {
    console.log(`  ✖ Notifications Drawer: ${e.message}`);
  }

  // 4. Customizer Panel
  try {
    const customizerHandle = await page.$('.handle button');
    if (customizerHandle) {
      await customizerHandle.click();
      await new Promise(r => setTimeout(r, 600));
      const panel = await page.$('#app-customizer');
      if (panel) {
        passed++;
        console.log('  ✔ Customizer Panel: Opened cleanly');
        const closeBtn = await page.$('#app-customizer button.card-control');
        if (closeBtn) await closeBtn.click();
        await new Promise(r => setTimeout(r, 300));
      }
    }
  } catch (e) {
    console.log(`  ✖ Customizer: ${e.message}`);
  }

  return passed === total;
}

async function run() {
  console.log('====================================================');
  console.log('   LTEMPLATE E2E SMOKE & INTEGRATION TEST RUNNER     ');
  console.log('====================================================');
  console.log(`Using Chrome: ${CHROME_PATH}`);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });

  const page = await browser.newPage();

  // Favicons
  const faviconsOk = await testFavicons(page);

  // Route Crawl
  console.log(`\n🔍 [Routing Health Crawl: ${routesToVerify.length} Routes]`);
  let passedRoutes = 0;
  for (let i = 0; i < routesToVerify.length; i++) {
    const route = routesToVerify[i];
    const fullUrl = `${BASE_URL}${route.path}`;
    try {
      await page.goto(fullUrl, { waitUntil: 'networkidle2', timeout: 15000 });
      await new Promise(r => setTimeout(r, 300));
      const ok = await page.evaluate(() => {
        const root = document.querySelector('app-root');
        return root && root.children.length > 0;
      });
      if (ok) {
        passedRoutes++;
        console.log(`  [${i + 1}/${routesToVerify.length}] ✔ ${route.section} -> ${route.name} (${route.path})`);
      } else {
        console.log(`  [${i + 1}/${routesToVerify.length}] ✖ ${route.section} -> ${route.name} (${route.path}) - Empty DOM`);
      }
    } catch (err) {
      console.log(`  [${i + 1}/${routesToVerify.length}] ✖ ${route.section} -> ${route.name} (${route.path}) - ${err.message}`);
    }
  }

  // Overlays
  const overlaysOk = await testDropdownsAndOverlays(page);

  await browser.close();

  console.log('\n====================================================');
  console.log('                E2E TEST SUMMARY                    ');
  console.log('====================================================');
  console.log(`Total Routes: ${passedRoutes}/${routesToVerify.length} passed`);
  console.log(`Favicons    : ${faviconsOk ? 'ALL PASSED' : 'SOME FAILED'}`);
  console.log(`Overlays    : ${overlaysOk ? 'ALL PASSED' : 'SOME FAILED'}`);
  console.log('====================================================\n');

  if (passedRoutes === routesToVerify.length && faviconsOk && overlaysOk) {
    console.log('✔ ALL E2E INTEGRATION CHECKS PASSED');
    process.exit(0);
  } else {
    console.error('✖ SOME E2E CHECKS FAILED');
    process.exit(1);
  }
}

run().catch(err => {
  console.error('E2E execution failed:', err);
  process.exit(1);
});
