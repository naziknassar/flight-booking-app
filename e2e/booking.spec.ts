import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)

async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([])
}

test('search from the home page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'One way' }).click()
  // Every typed letter must survive, and a country name finds its airport.
  const destination = page.getByRole('combobox', { name: 'To' })
  await destination.click()
  await destination.pressSequentially('sri')
  await expect(destination).toHaveValue('sri')
  await page.getByRole('option', { name: /Colombo/ }).click()
  await expect(destination).toHaveValue('Colombo (CMB)')
  await page.getByRole('button', { name: 'Open calendar' }).click()
  await page.getByRole('button', { name: 'Next month' }).click()
  await page.getByRole('gridcell').getByText('15', { exact: true }).click()
  await page.getByRole('button', { name: 'Search flights' }).click()
  await expect(page.getByText(/Flights found: \d+/)).toBeVisible()
})

test('one click moves between open fields', async ({ page }) => {
  // Tall enough that no calendar has to open over another field.
  await page.setViewportSize({ width: 1280, height: 1200 })
  await page.goto('/')
  const calendars = page.getByRole('button', { name: /Open calendar/ })
  await calendars.last().click()
  await expect(page.getByRole('dialog', { name: /Return date/ })).toBeVisible()
  await calendars.first().click()
  await expect(page.getByRole('dialog', { name: /Departure date/ })).toBeVisible()
  await expect(page.getByRole('dialog', { name: /Return date/ })).toBeHidden()
  await page.getByRole('combobox', { name: 'From' }).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
  // An open list hides the rest of the page from screen readers only; the click still has to land.
  await page.getByRole('button', { name: /Open calendar/, includeHidden: true }).last().click()
  await expect(page.getByRole('dialog', { name: /Return date/ })).toBeVisible()
  await expect(page.getByRole('listbox')).toBeHidden()
})

test('change the search without leaving the results', async ({ page }) => {
  await page.goto(`/search?from=DXB&to=LHR&date=${day(2)}&adults=1&children=0&infants=0`)
  await expect(page.getByText(/Flights found: 6/)).toBeVisible()
  await page.getByRole('button', { name: /Sort by/ }).click()
  await page.getByRole('option', { name: 'Lowest price' }).click()
  await expect(page).toHaveURL(/sort=price/)
  await page.reload()
  await expect(page.getByRole('button', { name: /Sort by/ })).toContainText('Lowest price')
  // Scrolled down, the bar stays in reach. Let each scroll finish: a scroll closes an open list.
  await page.mouse.wheel(0, 2000)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200)
  await expect(page.getByRole('button', { name: 'Change search' })).toBeInViewport()
  await page.getByRole('button', { name: 'Change search' }).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  const destination = page.getByRole('combobox', { name: 'To' })
  await destination.click()
  await page.getByRole('option', { name: /Istanbul/ }).click()
  await page.getByRole('button', { name: 'Search flights' }).click()
  await expect(page).toHaveURL(/to=IST/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('IST')
  await expect(page.getByRole('button', { name: 'Search flights' })).toBeHidden()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`book, find, check in and cancel (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    await accessible(page)

    await page.goto(`/search?from=DXB&to=LHR&date=${day(1)}&adults=1&children=1&infants=0`)
    await expect(page.getByText(/Flights found: 6/)).toBeVisible()
    await accessible(page)
    // The last flight of tomorrow is inside the check-in window.
    await page.getByRole('button', { name: /^Flex/ }).last().click()
    await page.getByRole('button', { name: 'Continue' }).click()

    await page.getByRole('button', { name: 'Fill with sample details' }).click()
    const map = page.getByRole('group', { name: /Seats on/ })
    // Pick two free seats; the second dark run finds the first run's seats already sold.
    for (let i = 0; i < 2; i++) await map.locator('button[aria-pressed="false"]:enabled').first().click()
    await expect(page.getByText(/Your seats are held until/)).toBeVisible()
    await accessible(page)

    await page.getByLabel('Decline the payment').check()
    await page.getByRole('button', { name: /^Pay / }).click()
    await expect(page.getByText('The test payment was declined')).toBeVisible()
    await page.getByLabel('Approve the payment').check()
    await page.getByRole('button', { name: /^Pay / }).click()

    const heading = page.getByRole('heading', { name: /^Booking [A-Z0-9]{6}$/ })
    await expect(heading).toBeVisible()
    const reference = (await heading.innerText()).split(' ')[1]!

    await page.getByRole('button', { name: 'Find another booking' }).click()
    await page.getByLabel('Booking reference').fill(reference)
    await page.getByLabel('Lead passenger last name').fill('Haddad')
    await page.getByRole('button', { name: 'Find booking' }).click()
    await page.getByRole('button', { name: 'Check in' }).click()
    await expect(page.getByText('You are checked in.')).toBeVisible()
    await accessible(page)
    await page.getByRole('button', { name: 'Cancel booking' }).click()
    await page.getByRole('button', { name: 'Yes, cancel it' }).click()
    await expect(page.getByText('Cancelled', { exact: true })).toBeVisible()
  })
}
