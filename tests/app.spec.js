const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
  });
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
});

// ── Test 1: 페이지 로드 ────────────────────────────────
test('페이지가 올바른 제목과 세 탭으로 로드된다', async ({ page }) => {
  await expect(page).toHaveTitle(/확률 시뮬레이터/);
  await expect(page.getByTestId('tab-coin')).toBeVisible();
  await expect(page.getByTestId('tab-dice')).toBeVisible();
  await expect(page.getByTestId('tab-marble')).toBeVisible();
  await expect(page.getByTestId('btn-reset')).toBeVisible();
});

// ── Test 2: 동전 던지기 기본 동작 ──────────────────────
test('동전 던지기: 10회 실행 후 합계가 10이 된다', async ({ page }) => {
  // Default tab is coin, default trials is 10
  await page.getByTestId('coin-btn-run').click();

  const total = parseInt(await page.getByTestId('coin-total').textContent());
  expect(total).toBe(10);

  const heads = parseInt(await page.getByTestId('coin-heads-count').textContent());
  const tails = parseInt(await page.getByTestId('coin-tails-count').textContent());
  expect(heads + tails).toBe(10);
  expect(heads).toBeGreaterThanOrEqual(0);
  expect(tails).toBeGreaterThanOrEqual(0);
});

// ── Test 3: 시행 횟수 선택 ──────────────────────────────
test('동전 던지기: 100회 버튼 선택 후 실행하면 합계가 100이 된다', async ({ page }) => {
  await page.getByTestId('coin-trial-100').click();
  await expect(page.getByTestId('coin-trial-100')).toHaveClass(/active/);

  await page.getByTestId('coin-btn-run').click();
  const total = parseInt(await page.getByTestId('coin-total').textContent());
  expect(total).toBe(100);
});

// ── Test 4: 누적 초기화 ─────────────────────────────────
test('누적 초기화 후 모든 카운터가 0으로 돌아간다', async ({ page }) => {
  await page.getByTestId('coin-btn-run').click();
  const totalBefore = parseInt(await page.getByTestId('coin-total').textContent());
  expect(totalBefore).toBeGreaterThan(0);

  await page.getByTestId('btn-reset').click();

  expect(parseInt(await page.getByTestId('coin-total').textContent())).toBe(0);
  expect(parseInt(await page.getByTestId('coin-heads-count').textContent())).toBe(0);
  expect(parseInt(await page.getByTestId('coin-tails-count').textContent())).toBe(0);
});

// ── Test 5: 탭 전환 및 주사위 굴리기 ───────────────────
test('주사위 탭 전환 후 100회 굴리기: 총 합이 100이 된다', async ({ page }) => {
  await page.getByTestId('tab-dice').click();
  await expect(page.getByTestId('tab-dice')).toHaveClass(/active/);
  await expect(page.getByTestId('dice-total')).toBeVisible();

  await page.getByTestId('dice-trial-100').click();
  await page.getByTestId('dice-btn-run').click();

  const total = parseInt(await page.getByTestId('dice-total').textContent());
  expect(total).toBe(100);

  // All 6 faces should be rendered
  for (let i = 1; i <= 6; i++) {
    await expect(page.locator(`[data-testid="dice-face-${i}"]`)).toBeVisible();
  }
});

// ── Test 6: 구슬 뽑기 탭 및 이론값 표시 ───────────────
test('구슬 탭: 초기 이론값이 올바르게 표시된다', async ({ page }) => {
  await page.getByTestId('tab-marble').click();
  await expect(page.getByTestId('marble-theory')).toBeVisible();

  const theory = await page.getByTestId('marble-theory').textContent();
  expect(theory).toContain('10개');
  expect(theory).toContain('30%');
  expect(theory).toContain('40%');
});

// ── Test 7: 구슬 수 조절 ────────────────────────────────
test('구슬 뽑기: 빨간 구슬 증가 시 이론값 갱신된다', async ({ page }) => {
  await page.getByTestId('tab-marble').click();

  // Increase red marble count by clicking + button
  const addRedBtn = page.locator('[aria-label="빨간 구슬 증가"]');
  await addRedBtn.click(); // red: 3 → 4

  const redCount = await page.getByTestId('marble-red-count').textContent();
  expect(parseInt(redCount)).toBe(4);

  const theory = await page.getByTestId('marble-theory').textContent();
  // Total = 4+3+4 = 11; red = 4/11 ≈ 36%
  expect(theory).toContain('11개');
});

// ── Test 8: 구슬 뽑기 실행 ──────────────────────────────
test('구슬 뽑기: 1000회 실행 후 총 시행 1000이 된다', async ({ page }) => {
  await page.getByTestId('tab-marble').click();
  await page.getByTestId('marble-trial-1000').click();
  await page.getByTestId('marble-btn-run').click();

  const total = parseInt(await page.getByTestId('marble-total').textContent());
  expect(total).toBe(1000);

  const red = parseInt(await page.getByTestId('marble-result-red').textContent());
  const blue = parseInt(await page.getByTestId('marble-result-blue').textContent());
  const yellow = parseInt(await page.getByTestId('marble-result-yellow').textContent());
  expect(red + blue + yellow).toBe(1000);
});

// ── Test 9: localStorage 지속성 ────────────────────────
test('localStorage: 새 페이지에서도 누적 데이터가 유지된다', async ({ page, context }) => {
  await page.getByTestId('coin-trial-10').click();
  await page.getByTestId('coin-btn-run').click();
  const total1 = parseInt(await page.getByTestId('coin-total').textContent());
  expect(total1).toBe(10);

  // Open new page in same context — localStorage is shared
  const page2 = await context.newPage();
  await page2.goto('/');
  await page2.waitForLoadState('domcontentloaded');

  const total2 = parseInt(await page2.getByTestId('coin-total').textContent());
  expect(total2).toBe(10);
  await page2.close();
});

// ── Test 10: 누적 반복 실행 ─────────────────────────────
test('동전 던지기: 여러 번 실행하면 합계가 누적된다', async ({ page }) => {
  await page.getByTestId('coin-trial-10').click();
  await page.getByTestId('coin-btn-run').click();
  await page.getByTestId('coin-btn-run').click();
  await page.getByTestId('coin-btn-run').click();

  const total = parseInt(await page.getByTestId('coin-total').textContent());
  expect(total).toBe(30);
});
