# EV Academy: App Store Optimization (ASO)

> **Before you publish:** this copy describes what the app currently does. Update it if the app
> changes. Do not claim features that do not exist in the app. Facts below come from the academy's
> own course data exposed by the API (programme titles, levels, hours, module counts and prices
> come from the live catalogue). If you change the catalogue in the admin area, review this file.

## 1. Name

| Store | Field | Text | Limit |
|---|---|---|---|
| Both | App name | **EV Academy** | 30 |
| Google Play | Title | **EV Academy: EV Training** (23) | 30 |
| App Store | Subtitle | **EV programmes and certificates** (31) | 30 |

## 2. Short description (Google Play, 80 characters maximum)

    Browse EV programmes and verify EV Academy certificates.

56 characters.

## 3. Full description (Google Play 4,000 / App Store 4,000 characters)

    EV Academy is the mobile companion for the EV Academy training website.

    WHAT YOU CAN DO IN THE APP
    - Browse EV training programmes from the live academy catalogue, including level, duration,
      module count and price.
    - Open a programme to see its module titles.
    - Enrol on the EV Academy website from a programme page when a website address is configured in
      the app.
    - Verify an EV Academy certificate by entering its certificate ID. The check shows the holder,
      programme, issue date and whether the certificate is valid or revoked.
    - View your account name and email, and sign out.

    SIGN IN
    Sign in with a 4-digit code sent to your email. There is no password to remember, and it is the
    same EV Academy account you use on the website.

    Enrolment and payment happen on the EV Academy website.

    Questions? Visit the EV Academy website and use the contact page.

## 4. Keywords

App Store keyword field (100 characters, comma-separated, no spaces after commas, do not repeat
words from the app name):

    ev,electric vehicle,training,technician,battery,high voltage,charging,certificate,verify,safety

(98 characters.) Google Play has no keyword field: it reads the title, short description and full
description, so those already repeat the main terms naturally.

Keyword themes, in priority order: EV training, EV technician, EV programmes, EV certification,
verify certificate.

## 5. Category

- **Primary:** Education (both stores)
- **Secondary (App Store, optional):** Business

## 6. Screenshot plan (matches screens that exist in the app)

Use real screens from the app on a dark device frame. Same order in both stores.

| # | Screen | Caption (short, large text above the phone) |
|---|---|---|
| 1 | Welcome: three floating cards, "Learn EV Skills. Get Certified." | Learn EV skills. Get certified. |
| 2 | Login: email field and "Send me the code" | Sign in with just your email |
| 3 | Programmes tab: live programme list with level, hours, modules and price | Browse EV programmes |
| 4 | Programme detail: module titles and "Enrol on the website" (when configured) | See what each programme covers |
| 5 | Verify certificate: certificate ID result showing holder, programme, issue date and status | Verify a certificate |

Sizes change over time: check the current requirements in Play Console and App Store Connect
before exporting. Typical phone sizes are 1080 x 1920 (Play) and 1320 x 2868 (App Store 6.9").
Capture them from a simulator or from `npx expo start` running on a device.

## 7. Other store fields

- **Privacy policy URL:** `<your website>/privacy`
- **Support / marketing URL:** `<your website>/contact` and `<your website>`
- **Age rating:** answer the questionnaires honestly (the app has no user-generated content).
- **Data safety / privacy labels:** the app collects an email address and a name (for sign-in and
  certificates) and sends them to the EV Academy API. Confirm against your real data practices.
