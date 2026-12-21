# Localization

## Supported modes

- **Tamil** displays Tamil interface copy.
- **English** displays English interface copy.
- **Tamil + English** uses Tamil first and adds English to navigation, page titles, and selected action labels. Compact labels and invoices use Tamil.

The display settings are available on demo entry and through Settings. English is the default language. Large (115%) is the default display size. Simpler wording and larger text came from client feedback.

## Architecture and persistence

The dictionaries are in src/locales/en.json and src/locales/ta.json. PreferencesProvider supplies t() for compact copy, label() for selected bilingual labels, and LocalizedLabel for stacked navigation. Lookup uses normalized English keys and named placeholders. Add entries to both resources when adding interface copy. HTML language metadata follows the primary language.

The UI saves a versioned preference object under mobile-store-pos-preferences-v1 in LocalStorage. Settings are independent of the database and backup format. Invalid values fall back to defaults. Font files and dictionaries are local assets.

## Initial Tamil glossary

- Dashboard — வியாபார சுருக்கம்
- Sales — விற்பனை
- Billing — பில்
- Products — பொருட்கள்
- Stock — சரக்கு இருப்பு
- Customers — வாடிக்கையாளர்கள்
- Income — வருமானம்
- Expenses — செலவுகள்
- Profit — இலாபம்
- Net profit — நிகர இலாபம்
- Credit — கடன்
- Outstanding credit — நிலுவைக் கடன்
- Repairs — திருத்த வேலைகள்
- Reload — ரீலோட்
- Employee — ஊழியர்
- Salary — சம்பளம்
- Reports — அறிக்கைகள்
- Settings — அமைப்புகள்
- New sale — புதிய விற்பனை
- Add product — பொருள் சேர்க்க
- Print invoice — பில் அச்சிடு
- Search — தேடுக
- Save — சேமிக்க
- Cancel — ரத்து செய்
- Edit — மாற்று
- Delete — நீக்கு
- Cash — ரொக்கம்
- Payment — பணம் செலுத்துதல்
- Balance — மீதித் தொகை

Use short Sri Lankan Tamil phrases and confirm terms with the client. Preserve product, carrier and customer names, codes, and user-entered notes. Persist canonical status and payment values and translate their display. CSV headers remain stable. Keep LKR formatting and the Asia/Colombo business date. Include copy for visible labels, validation, dialog messages and accessible names.

Admin settings and editors use these dictionaries. Category records carry separate Tamil and English names. Product, contact and employee values are displayed as entered. The existing versioned preference key now stores icon size with a Large fallback for older values.

The Firebase sign-in settings apply to the email verification screen, including actions, errors and the resend countdown. The POS requests English email for English display and Tamil for Tamil or bilingual display. Firebase applies the configured email template.

Monetary displays in every language use the shared LKR format with `Rs. `, grouped thousands and two decimal places. Entry fields retain their native numeric values and show the prefix beside the amount. CSV fields and stored numbers retain their existing machine-readable formats.
