# WhatsApp Source Attribution

## Purpose
When a visitor clicks a WhatsApp link on the site, this helper appends the current page path and optional campaign query to the prefilled message. It does not collect data, use cookies, or send anything to a server.

## Installation
1. Include the helper near the end of each HTML page, before </body>:
   <script src="/scripts/whatsapp-source-attribution.js" defer></script>
2. Test all WhatsApp buttons and embedded helper/panel links on mobile and desktop.
3. Test campaign links such as https://fashionbuddy.pages.dev/?utm_source=facebook&utm_campaign=jersey_post. The campaign will be reflected in the prefilled WhatsApp message.
4. Do not publish without testing: the helper only alters the clicked link's URL and doesn't message anyone automatically.

## Attribution caveat
This tracks attribution in the customer's WhatsApp prefilled message, not analytics dashboards or actual orders. Customer can edit or delete the source line.
