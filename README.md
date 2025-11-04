AI Passport Photo Booth - Minimal MVP (Bahasa Melayu default, DuitNow QR placeholder)

How to run locally (simple):
1. Install Parcel globally if you don't have it: `npm i -g parcel`
2. In project folder, run `npm install`
3. Then `npm run start`
4. Open browser to the local URL shown by Parcel.

Notes:
- This is a lightweight demo. It uses face-api from CDN to detect face (TinyFaceDetector).
- Payment is a placeholder DuitNow QR (static). Replace with real merchant QR / payment integration later.
- Default language is Bahasa Melayu; you can toggle to English.

Deploy to Vercel:
- You can deploy this folder directly to Vercel. Vercel will detect it as a static site served by Parcel.
