# Neha Enterprises — Customer Support Architecture

- **Route**: `/account/support` ([AccountSupportClient.js](file:///g:/Usama/Usama/Neha%20enterpises/components/account/AccountSupportClient.js))
- **Categories (9)**: Order issue, Delivery issue, Product issue, Installation issue, Payment issue, Return or refund, Warranty, Custom PC support, General enquiry.
- **Validation**: `validateSupportTicketInput` enforces category, subject (≥4 chars), and description (≥10 chars).
- **Honest preview**: Generates local `TKT-DEMO-` records only; never claims a ticket reached support staff and never fabricates agent replies. Attachment selector previews filenames locally without uploading.
- **Connected Business Enquiries**: `/business` records preview B2B enquiries into `/account/business-enquiries` when signed into a demo account.
