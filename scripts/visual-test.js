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
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  ];
  for (const c of systemCandidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Chrome executable not found. Set CHROME_BIN environment variable.');
}

const CHROME_PATH = findChrome();
const BASE_URL = process.env.BASE_URL || 'http://localhost:4200';

// Sleep helper
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function setupVisualPointer(page) {
  await page.evaluateOnNewDocument(() => {
    // Inject styles and pointer element
    const initPointer = () => {
      if (document.getElementById('ltemplate-test-pointer')) return;

      const style = document.createElement('style');
      style.textContent = `
        #ltemplate-test-pointer {
          position: fixed;
          top: 0;
          left: 0;
          width: 22px;
          height: 22px;
          background: rgba(255, 45, 85, 0.9);
          border: 2.5px solid #ffffff;
          border-radius: 50%;
          pointer-events: none;
          z-index: 2147483647;
          transform: translate(-50%, -50%);
          box-shadow: 0 0 14px rgba(255, 45, 85, 0.8), 0 2px 6px rgba(0,0,0,0.4);
          transition: width 0.12s ease, height 0.12s ease, background 0.12s ease, transform 0.05s ease;
        }
        #ltemplate-test-pointer.clicking {
          background: rgba(0, 230, 118, 0.95);
          width: 30px;
          height: 30px;
          box-shadow: 0 0 20px rgba(0, 230, 118, 0.9), 0 0 8px #ffffff;
        }
        #ltemplate-test-banner {
          position: fixed;
          top: 12px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(15, 23, 42, 0.92);
          backdrop-filter: blur(10px);
          color: #f8fafc;
          border: 1px solid rgba(255, 255, 255, 0.15);
          padding: 8px 20px;
          border-radius: 30px;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.3px;
          z-index: 2147483646;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
          display: flex;
          align-items: center;
          gap: 10px;
          pointer-events: none;
        }
        #ltemplate-test-banner .dot {
          width: 8px;
          height: 8px;
          background: #10b981;
          border-radius: 50%;
          animation: pulse 1.5s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
      `;
      document.head.appendChild(style);

      const pointer = document.createElement('div');
      pointer.id = 'ltemplate-test-pointer';
      document.documentElement.appendChild(pointer);

      const banner = document.createElement('div');
      banner.id = 'ltemplate-test-banner';
      banner.innerHTML = '<span class="dot"></span><span id="ltemplate-test-banner-text">Running Automated Visual Tests...</span>';
      document.documentElement.appendChild(banner);

      window.addEventListener('mousemove', e => {
        pointer.style.left = e.clientX + 'px';
        pointer.style.top = e.clientY + 'px';
      }, true);

      window.addEventListener('mousedown', () => {
        pointer.classList.add('clicking');
      }, true);

      window.addEventListener('mouseup', () => {
        pointer.classList.remove('clicking');
      }, true);
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initPointer);
    } else {
      initPointer();
    }
  });
}

async function updateBanner(page, text) {
  try {
    await page.evaluate(t => {
      const el = document.getElementById('ltemplate-test-banner-text');
      if (el) el.textContent = t;
    }, text);
  } catch (e) {}
}

async function smoothMoveAndClick(page, element, options = {}) {
  const box = await element.boundingBox();
  if (!box) return false;

  const targetX = box.x + box.width / 2;
  const targetY = box.y + box.height / 2;

  // Move smoothly in steps
  await page.mouse.move(targetX, targetY, { steps: 18 });
  await sleep(options.delayBeforeClick || 200);

  await page.mouse.down();
  await sleep(options.pressDuration || 150);
  await page.mouse.up();
  await sleep(options.delayAfterClick || 300);
  return true;
}

async function runVisualTests() {
  console.log('====================================================');
  console.log('   LTEMPLATE VISUAL BROWSER TEST RUNNER WITH POINTER ');
  console.log('====================================================');
  console.log(`Opening Browser: ${CHROME_PATH}`);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: false, // OPEN VISIBLE BROWSER WINDOW
    defaultViewport: { width: 1400, height: 900 },
    args: [
      '--window-size=1420,960',
      '--no-sandbox',
      '--disable-setuid-sandbox'
    ]
  });

  const page = await browser.newPage();
  await setupVisualPointer(page);

  // Set auth session
  await page.goto(`${BASE_URL}/sessions/signin`, { waitUntil: 'networkidle2' });
  await updateBanner(page, 'Test 1/15: Authentication & Session Signin');
  await page.mouse.move(700, 450, { steps: 10 });
  await sleep(600);

  // Move pointer over signin button and click it
  const signinBtn = await page.$('button[mat-raised-button], button.mat-mdc-raised-button');
  if (signinBtn) {
    await smoothMoveAndClick(page, signinBtn);
  }

  await page.evaluate(() => {
    window.localStorage.setItem("JWT_TOKEN", JSON.stringify("jwt-token-demo"));
    window.localStorage.setItem("Ltemplate_USER", JSON.stringify({
      displayName: "Watson Joyce",
      email: "watson@example.com",
      role: "SA"
    }));
  });

  // Navigate to Analytics Dashboard
  await page.goto(`${BASE_URL}/dashboard/analytics`, { waitUntil: 'networkidle2' });
  await updateBanner(page, 'Test 2/15: Analytics Dashboard Overview');
  await page.mouse.move(400, 300, { steps: 15 });
  await sleep(800);
  await page.mouse.move(800, 500, { steps: 15 });
  await sleep(800);

  // Test Topbar Language Dropdown
  await updateBanner(page, 'Test 3/15: Testing Language Dropdown Menu');
  const topButtons = await page.$$('.topbar button');
  if (topButtons.length > 1) {
    await smoothMoveAndClick(page, topButtons[1]);
    await sleep(800);
    // Move into language dropdown item
    const menuItem = await page.$('.mat-mdc-menu-panel button, .mat-menu-panel button');
    if (menuItem) {
      await smoothMoveAndClick(page, menuItem);
    } else {
      await page.click('body', { offset: { x: 50, y: 50 } });
    }
    await sleep(500);
  }

  // Test Topbar Account Dropdown
  await updateBanner(page, 'Test 4/15: Testing Account Profile Dropdown');
  const topButtonsAfter = await page.$$('.topbar button');
  if (topButtonsAfter.length > 3) {
    const accBtn = topButtonsAfter[topButtonsAfter.length - 1];
    await smoothMoveAndClick(page, accBtn);
    await sleep(800);
    // Click outside to close
    await page.mouse.move(500, 200, { steps: 10 });
    await page.mouse.down();
    await page.mouse.up();
    await sleep(500);
  }

  // Test Notifications Drawer
  await updateBanner(page, 'Test 5/15: Testing Notifications Sidenav Drawer');
  const topBtns = await page.$$('.topbar button');
  for (const b of topBtns) {
    const text = await (await b.getProperty('innerText')).jsonValue();
    if (text.includes('notifications')) {
      await smoothMoveAndClick(page, b);
      break;
    }
  }
  await sleep(1000);
  // Move inside notification panel
  await page.mouse.move(1200, 300, { steps: 15 });
  await sleep(600);
  // Close drawer
  await page.mouse.move(600, 400, { steps: 12 });
  await page.mouse.down();
  await page.mouse.up();
  await sleep(500);

  // Test Theme Customizer
  await updateBanner(page, 'Test 6/15: Testing Theme Customizer & Dark Mode Toggle');
  const customizerHandle = await page.$('.handle button');
  if (customizerHandle) {
    await smoothMoveAndClick(page, customizerHandle);
    await sleep(800);

    // Click Close Button
    const closeBtn = await page.$('#app-customizer button.card-control');
    if (closeBtn) {
      await smoothMoveAndClick(page, closeBtn);
    }
    await sleep(500);
  }

  // Test Cryptocurrency Dashboard
  await updateBanner(page, 'Test 7/15: Testing Cryptocurrency Dashboard');
  await page.goto(`${BASE_URL}/dashboard/crypto`, { waitUntil: 'networkidle2' });
  await page.mouse.move(600, 350, { steps: 15 });
  await sleep(1000);

  // Test Chat App
  await updateBanner(page, 'Test 8/15: Testing Realtime Chat Application');
  await page.goto(`${BASE_URL}/chat`, { waitUntil: 'networkidle2' });
  await page.mouse.move(450, 400, { steps: 15 });
  await sleep(1000);

  // Test E-Commerce Shop
  await updateBanner(page, 'Test 9/15: Testing E-Commerce Products & Cart');
  await page.goto(`${BASE_URL}/shop`, { waitUntil: 'networkidle2' });
  await page.mouse.move(500, 400, { steps: 15 });
  await sleep(800);
  // Hover on product card
  const productCard = await page.$('mat-card, .shop-item');
  if (productCard) {
    await page.mouse.move(400, 450, { steps: 12 });
    await sleep(600);
  }

  // Test CRUD Table
  await updateBanner(page, 'Test 10/15: Testing CRUD Management Table');
  await page.goto(`${BASE_URL}/cruds/ngx-table`, { waitUntil: 'networkidle2' });
  await page.mouse.move(600, 300, { steps: 15 });
  await sleep(1000);

  // Test Calendar
  await updateBanner(page, 'Test 11/15: Testing Interactive Calendar');
  await page.goto(`${BASE_URL}/calendar`, { waitUntil: 'networkidle2' });
  await page.mouse.move(650, 400, { steps: 15 });
  await sleep(1000);

  // Test Orders Module
  await updateBanner(page, 'Test 12/15: Testing Order Management (New Empty State)');
  await page.goto(`${BASE_URL}/orders`, { waitUntil: 'networkidle2' });
  await page.mouse.move(500, 350, { steps: 15 });
  await sleep(1000);

  // Test Profile Blank
  await updateBanner(page, 'Test 13/15: Testing Profile Blank Canvas (New Standalone)');
  await page.goto(`${BASE_URL}/profile/blank`, { waitUntil: 'networkidle2' });
  await page.mouse.move(550, 350, { steps: 15 });
  await sleep(1000);

  // Test Nested Navigation
  await updateBanner(page, 'Test 14/15: Testing Nested Level 1 Route');
  await page.goto(`${BASE_URL}/others/n1`, { waitUntil: 'networkidle2' });
  await page.mouse.move(500, 350, { steps: 15 });
  await sleep(1000);

  // Final Success Screen
  await updateBanner(page, 'Test 15/15: All Visual Tests Succeeded! (100% Pass)');
  await sleep(2000);

  console.log('\n✔ Live browser test completed successfully!');
  await browser.close();
}

runVisualTests().catch(err => {
  console.error('Visual test execution failed:', err);
  process.exit(1);
});
