# What you must do manually

Do these in order after the site and apps are deployed.

## A. Before deploying
1. **Website address:** set `NEXT_PUBLIC_SITE_URL` (frontend) to your real domain, for example
   `https://www.your-domain.com`. Also set `NEXT_PUBLIC_API_URL` to your deployed backend.
2. **Run `npm run build` in `frontend/`** and fix anything it reports. Then open
   `/robots.txt`, `/sitemap.xml`, `/llms.txt` on the deployed site and check the domain is correct.
3. **Email codes:** in `backend/.env` set `RESEND_API_KEY`, `MAIL_FROM_EMAIL` (a sender on a domain
   you have verified in Resend) and `MAIL_FROM_NAME`. Without them the sign-in code is only
   printed in the server log. Also set `CORS_ORIGIN` to your website address.
4. **Contact details:** the email, phone and address on the Contact page look like placeholders.
   Replace them with real ones.
5. **Confirm policy wording:** the FAQ states lifetime access, unlimited assessment retakes and
   payment through Razorpay. Check that these match your real policy. Refund and accreditation
   statements were removed because nothing in the code supports them: add them only if true.

## B. Search engines
6. **Google Search Console:** add your domain, verify it, then check Indexing, Sitemaps and the
   Core Web Vitals and Rich results reports.
7. **Sitemap:** submit `https://your-domain/sitemap.xml` in Google Search Console and in
   Bing Webmaster Tools.
8. **Bing Webmaster Tools:** add and verify the site (you can import it from Search Console).
9. **Structured data check:** paste a course page URL into Google's Rich Results Test.
10. **Google Business Profile:** create or claim it with accurate business name, category,
    address or service area, phone and website. Use the same name and details as the website.

## C. The mobile app
11. **Replace placeholders:** change the bundle ID and package (`com.evacademy.app`) in
    `mobile/app.json` if you want a different one, before the first store upload.
12. **Build the apps:** use EAS Build (`npx eas build`) for Android (AAB) and iOS. Expo Go cannot
    be published.
13. **Play Console:** create the listing, upload the AAB, then fill in the store listing from
    `mobile/ASO.md`, the privacy policy URL (`/privacy`), the Data safety form and content rating.
14. **App Store Connect (iOS):** create the app, upload the build, add listing text and screenshots,
    and complete the privacy labels. This needs an Apple Developer account.
15. **Store links:** once live, set `NEXT_PUBLIC_PLAY_STORE_URL` and `NEXT_PUBLIC_APP_STORE_URL`
    in the website environment (the current links are placeholders) and redeploy.
16. **Deep links over https:** follow "Turning on https links" in `mobile/DEEP_LINKS.md`
    (set `EXPO_PUBLIC_SITE_URL`, host `assetlinks.json` and `apple-app-site-association`).
17. **Screenshots:** capture the five screens listed in `mobile/ASO.md`, and replace the
    placeholder Home screen with the real one before publishing.
