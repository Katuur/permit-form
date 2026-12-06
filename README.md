# West Vancouver Permit Hub: application form (test build)

A clickable prototype of the building permit application form, for testing.
It is not an official District of West Vancouver service. Nothing typed into it
is sent anywhere: answers are kept only in the tester's own browser
(`localStorage`). Please don't enter real personal information.

- Live test page: https://katuur.github.io/permit-form/
- `index.html`: the whole form in one self-contained file (no build step).
- `data/parcels-sample.json`: the 25 real lots from the District's public
  WestMap services that the form uses. It holds no owner names.
- `old-prototype/`: the earlier address-first prototype, kept for reference.
  It is still served at https://katuur.github.io/permit-form/old-prototype/
