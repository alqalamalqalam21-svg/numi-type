# NUMI TYPE — Code signing: what is ready and what only the owner can do

## Why signing matters
Without a certificate, Windows shows "Windows protected your PC /
unknown publisher" the first time the installer runs. The app still
installs (More info → Run anyway). Signing removes that warning.

## What is already prepared (done by the assistant)
- The normal installer build is **signing-ready**: electron-builder signs
  automatically when the GitHub repository has these two secrets set:
  `CSC_LINK` (the certificate file, base64) and `CSC_KEY_PASSWORD`.
  No code change is needed the day a certificate exists.
- A **Microsoft Store package** (`.appx`) is built by CI on every push
  (job `build-store-package`, artifact `NUMI-TYPE-Store-Package`).
  Apps published through the Microsoft Store are **signed by Microsoft
  itself** — no certificate purchase needed.

## The three routes (owner picks one)
1. **Microsoft Store — recommended.** One-time developer account fee
   (~US$19, paid to Microsoft by the owner). Steps: register at
   partner.microsoft.com, create the app name "NUMI TYPE", upload the
   `.appx` from the CI artifact / GitHub release, submit for review.
   Microsoft signs it; updates go through the Store.
2. **Azure Trusted Signing** — ~US$10/month, needs an Azure account and
   identity validation by Microsoft (owner's own ID/documents).
3. **Classic OV certificate** — ~US$200–400/year from a CA (DigiCert,
   Sectigo…), identity validation required; then set the two GitHub
   secrets above and every future build is signed automatically.

## What the assistant cannot do
Buy a certificate or pass identity verification in the owner's name —
that must be the owner himself, with his own payment and documents.
Everything technical around it is ready.
