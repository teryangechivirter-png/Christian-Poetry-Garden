CHRISTIAN POETRY GARDEN — EMAIL/PASSWORD WEBSITE PACKAGE

PACKAGE CONTENTS (7 FILES)
- index.html: public poetry website, collection filters, and author login/dashboard.
- style.css: responsive website design.
- script.js: Firebase email/password sign-in, password-reset email, public poem reading, and author publishing/editing/deleting.
- firebase-config.js: the Firebase web-app configuration for the existing project.
- firestore.rules: Firestore rules that allow public reading of published poems and restrict poem changes to the configured author UID.
- firebase.json: Firebase Hosting and Firestore deployment configuration.
- README.txt: these setup and deployment instructions.

AUTHENTICATION
- The website uses Email/Password sign-in. It does not offer public account registration.
- The author's account must already exist in Firebase Authentication > Users.
- In Firebase Console, open Build > Authentication > Sign-in method and make sure Email/Password is enabled.
- The author signs in using the email address and password for that existing Firebase account.
- The password-reset button sends a reset email to the address entered in the login field.
- Never send your password or password-reset link to anyone, including in a chat.

FIRESTORE SECURITY
- The included firestore.rules file contains the configured author UID.
- Before publishing these rules, check that the UID in the isOwner() function exactly matches the UID shown for the author's account in Firebase Authentication > Users.
- In Firebase Console, open Build > Firestore Database > Rules, review the rules, then publish them.
- Readers can view published poems. Only the configured author account can create, edit, or delete poems.
- Do not replace these rules with broad test rules such as: allow read, write: if true.

FIREBASE PROJECT
- The website configuration points to the existing Firebase project ID: christian-poetry-gareden.
- The Firebase web configuration is intended for browser use. Do not add passwords, service-account JSON files, or private keys to the website folder.
- Firestore Database must already be created in the Firebase project.

HOSTING / UPLOADING
- Keep all seven files together in one folder.
- Upload the complete extracted folder contents to a static host that supports HTML, CSS, JavaScript modules, and HTTPS. Do not upload only index.html.
- If using Firebase Hosting, the included firebase.json identifies the hosting folder and Firestore rules file. Firebase Hosting deployment normally requires the Firebase CLI on a computer.
- After deployment, open Firebase Console > Authentication > Settings > Authorized domains and add the exact hosting domain if it is not already listed.
- Do not open index.html directly as a file (file://). The website needs to run from an HTTPS web host or local web server for its Firebase module imports and authentication to work correctly.

SAFETY AND COST
- Keep the author account password and verification codes private.
- Ask a parent or guardian to help with account and hosting settings where needed.
- Review hosting and Firebase usage limits before deploying. Do not add a billing account or upgrade a plan without a parent/guardian reviewing the costs.
