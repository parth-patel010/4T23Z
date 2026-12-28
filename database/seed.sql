-- Garg Online: sample content. Prices, names and text are examples: change them in the admin panel.
SET NAMES utf8mb4;

INSERT INTO settings (skey, svalue) VALUES
('shop_name','Garg Online'),
('tagline','Digital products & services'),
('announcement','Pay by UPI. Download as soon as your payment is confirmed.'),
('phone',''),('whatsapp',''),('email',''),('address',''),('hours','Mon to Sat, 10 am to 8 pm'),
('upi_id',''),('upi_name','Garg Online'),
('delivery_charge','60'),('free_delivery_above','999'),
('instagram',''),('facebook',''),('youtube',''),
('footer_note','Garg Online is an independent private service. We are not a government department or website.');

INSERT INTO categories (id,name,slug,tagline,sort_order) VALUES
(1,'Design templates','design-templates','Editable CDR and PSD files',1),
(2,'Software & digital tools','software-tools','Sheets, guides and utilities',2),
(3,'Products & accessories','accessories','Printing supplies, delivered',3);

INSERT INTO products (category_id,kind,name,name_hi,slug,format,short_desc,description,includes,mrp,price,stock,image,is_featured,sort_order) VALUES
(1,'digital','Wedding card design bundle','शादी कार्ड डिज़ाइन','wedding-card-design-bundle','CDR','Hindu wedding cards, save-the-dates and sangeet inserts. Change the names and print.','A ready set of wedding card layouts for print shops and designers. Every file opens in CorelDRAW with editable text, so you only change the names, date and venue.','Editable CDR files\nHindi and English wording\nFront, inside and insert layouts\nPrint-ready CMYK colours',999,149,NULL,'/img/products/wedding-card.webp',1,1),
(1,'digital','Photo frame templates','फोटो फ्रेम डिज़ाइन','photo-frame-templates','PSD','Birthday, couple, baby and family layouts. Drop in the photo and print.','Layered Photoshop templates for photo framing counters. Smart objects keep every photo in place, so a customer order takes minutes.','Layered PSD files\nSmart object photo slots\nCommon frame sizes\n300 DPI for print',999,149,NULL,'/img/products/photo-frame.webp',1,2),
(1,'digital','Mug print design pack','मग प्रिंट डिज़ाइन','mug-print-design-pack','PSD','Sublimation wraps for birthdays, couples, friends and offices.','Full-wrap mug layouts sized for standard 11 oz mugs. Replace the photo and name, mirror and print.','Standard 11 oz wrap size\nPhoto and text layouts\nLayered PSD files\nMirror-ready for sublimation',999,129,NULL,'/img/products/mug.webp',1,3),
(1,'digital','ID card templates','आईडी कार्ड डिज़ाइन','id-card-templates','CDR','School, office, hospital and event cards in portrait and landscape.','Clean identity card layouts for schools, offices and events, ready for PVC printing.','Portrait and landscape\nFront and back designs\nStandard CR80 size\nEditable CDR files',499,149,NULL,'/img/products/id-card.webp',1,4),
(1,'digital','Bill book formats','बिल बुक फॉर्मेट','bill-book-formats','CDR','GST and non-GST invoice, cash memo and challan layouts.','Bill book layouts for shops and small businesses in common sizes. Add the shop name and send to print.','GST and non-GST formats\nA4, A5 and 1/3 sizes\nCash memo and challan\nEditable CDR files',499,149,NULL,'/img/products/bill-book.webp',1,5),
(1,'digital','Invitation card collection','निमंत्रण कार्ड','invitation-card-collection','CDR','Engagement, haldi, birthday and housewarming invitations.','Occasion cards your customers ask for all year, with editable text and matching envelope art.','Many occasions\nPrint and WhatsApp sizes\nEditable CDR files',799,149,NULL,'/img/products/invitation.webp',1,6),
(1,'digital','Visiting card designs','विजिटिंग कार्ड','visiting-card-designs','CDR','Business cards for shops, doctors, salons, builders and more.','Business card layouts grouped by trade. Pick one, change the details and gang-print.','Front and back designs\nStandard 90 x 54 mm\nGrouped by business type\nEditable CDR files',999,149,NULL,'/img/products/visiting-card.webp',1,7),
(1,'digital','Shop banner templates','दुकान बैनर डिज़ाइन','shop-banner-templates','PSD','Grand opening, festival and sale banners for flex printing.','Large format banner layouts for flex printers, with space for shop name, photo and phone number.','Common flex sizes\nFestival and offer themes\nLayered PSD files',799,199,NULL,'/img/products/flex-banner.webp',0,8),
(2,'digital','GST billing Excel sheet','जीएसटी बिलिंग शीट','gst-billing-excel-sheet','XLSX','Make invoices, track dues and see monthly GST totals in one file.','A simple billing workbook for small shops. Type the items and the sheet works out tax, totals and balance.','Invoice maker\nCustomer dues list\nMonthly GST summary\nWorks in Excel and Google Sheets',599,99,NULL,'/img/products/gst-sheet.webp',1,9),
(2,'digital','Digital seva guide','डिजिटल सेवा गाइड','digital-seva-guide','PDF','A plain-language guide to common online forms and documents.','A step-by-step PDF for people who run or are opening a digital service centre.','Step-by-step instructions\nDocument checklists\nHindi and English',499,49,NULL,'/img/products/seva-guide.webp',0,10),
(3,'physical','PVC card sheets, 50 pack','पीवीसी कार्ड शीट','pvc-card-sheets','PACK','Blank inkjet PVC cards for ID, membership and document printing.','Blank white cards with an inkjet-ready coating on both sides.','50 blank cards\nInkjet-ready coating\nStandard CR80 size',699,449,40,'/img/products/pvc-card.webp',1,11),
(3,'physical','Glossy photo paper A4','ग्लॉसी फोटो पेपर','glossy-photo-paper-a4','PACK','180 GSM high-gloss inkjet paper, 50 sheets.','Quick-dry glossy paper for photo printing, passport sheets and framing.','50 sheets, A4\n180 GSM\nQuick-dry inkjet coating',399,249,60,'/img/products/photo-paper.webp',1,12);

INSERT INTO services (type,name,slug,short_desc,price_from,ask_label,sort_order) VALUES
('graphic','Poster design','poster-design','Offers, events, admissions and festivals',99,'Poster size or purpose',1),
('graphic','Banner design','banner-design','Flex and shop-front banners, ready for print',149,'Banner size',2),
('graphic','Logo design','logo-design','A logo for your shop, card and social pages',299,'Business name',3),
('graphic','Menu card design','menu-card-design','Cafe, restaurant and food cart menus',199,'Shop name',4),
('website','Shop website','shop-website','Your services, photos and a WhatsApp button',699,'Business name',5),
('website','Online store website','online-store-website','Sell products online with your own admin panel',0,'Business name',6),
('printing','Visiting card printing','visiting-card-printing','Matt, gloss and textured cards',0,'Quantity',7),
('printing','PVC card printing','pvc-card-printing','ID, membership and visiting cards on PVC',0,'Quantity',8),
('printing','Flex and banner printing','flex-printing','Any size, with eyelets',0,'Size in feet',9),
('document','PAN card help','pan-card-help','New application, correction and reprint',0,'New, correction or reprint',10),
('document','Aadhaar PVC card','aadhaar-pvc-card','Help ordering the official PVC card online',0,'',11),
('document','Driving licence help','driving-licence-help','Renewal, duplicate and address change',0,'State',12),
('document','RC and vehicle papers','rc-vehicle-papers','RC, transfer and insurance paperwork',0,'Vehicle number',13),
('document','Food licence (FSSAI)','food-licence-fssai','Registration and renewal for food shops',0,'Shop name',14),
('document','Ayushman card help','ayushman-card-help','Eligibility check and card download',0,'',15);

INSERT INTO slides (title,hindi,subtitle,button_text,button_url,image,sort_order) VALUES
('All your digital needs, in one place','आपका अपना डिजिटल सर्विस सेंटर','Design templates, websites, printing, accessories and document help from Garg Online.','Shop products','/shop','/img/hero/owner.webp',1),
('Print-ready designs your customers ask for','नाम बदलो, प्रिंट निकालो','Wedding cards, ID cards, mugs, frames and bill books in editable CDR and PSD files.','See all templates','/shop?cat=design-templates','/img/hero/templates.webp',2),
('A website for your shop, starting at ₹699','अपनी दुकान को ऑनलाइन लाएं','Your services, photos and a WhatsApp button on a site that works on every phone.','Book a website','/book?service=shop-website','/img/hero/website.webp',3);

INSERT INTO faqs (question,answer,sort_order) VALUES
('How do I get my file after payment?','Pay by UPI and enter your transaction number on the order page. Once we confirm the payment, download buttons appear on that same page. You can open it any time from Track order.',1),
('Which software do I need for the templates?','CDR files open in CorelDRAW and PSD files open in Adobe Photoshop. Each product shows its format on the card.',2),
('Can you change the design for me?','Yes. Book a graphic design service and mention the template you like in the message box.',3),
('Are you a government website?','No. Garg Online is a private service that helps with forms and printing. Government fees, where they apply, are separate from our service charge.',4),
('Do you deliver accessories to my city?','Accessories are sent by courier. The delivery charge is shown at checkout before you order.',5);

INSERT INTO pages (title,slug,body,sort_order) VALUES
('About us','about','Garg Online is a digital service centre. We sell ready-to-print design templates, simple business software and printing supplies, and we help people with websites, printing and everyday documents.\n\n## What we do\n- Software and digital tools\n- Products and accessories\n- Printing services\n- Graphic designing\n- Website development\n\n## How we work\nYou tell us what you need, we confirm the price before starting, and you can follow the status online with your booking number.',1),
('Privacy policy','privacy-policy','This is a starting draft. Please review it before your website goes live.\n\n## What we collect\nYour name, mobile number and the details you type when you order or book a service.\n\n## Why we collect it\nTo complete your order, contact you about it and show you its status.\n\n## What we never ask for\nWe never ask for your OTP, UPI PIN or card number on this website.',2),
('Refund policy','refund-policy','This is a starting draft. Please review it before your website goes live.\n\n## Digital files\nIf a file does not open or does not match its description, contact us and we will replace it or return your money.\n\n## Accessories\nTell us within 7 days of delivery if an item is damaged or wrong.\n\n## Services\nYou can cancel a booking before work starts.',3),
('Terms of use','terms','This is a starting draft. Please review it before your website goes live.\n\n## Using templates\nYou may use purchased templates for your own work and for your customers\' print jobs. You may not resell or share the original files.\n\n## Document services\nWe help you fill and submit forms. Approval is decided by the department concerned.',4);
