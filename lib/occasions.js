// Festival and occasion pages (/tyohar/<slug>). Like the city pages, each one
// must say something true and particular to that occasion; pages that only
// swap the festival name are treated as spam by Google.
// Freshness and delivery times must match lib/shipping.js and lib/faqs.js:
// peda keeps 4-5 days from dispatch; Bihar delivery takes 1-2 days.
export const occasions = [
  {
    slug: "diwali",
    name: "Diwali",
    hindi: "दिवाली के लिए पेड़ा",
    title: "Diwali ke liye Peda: Sakaddi ka Khoya Peda Online",
    description:
      "Diwali par Lakshmi puja ke bhog aur mehmaanon ke liye Tilanga Ji ka khoya peda. Desi ghee, roz haath se bana, poore Bihar mein 1-2 din mein delivery.",
    heading: "Diwali ka peda, Sakaddi se seedha ghar",
    intro:
      "Diwali par mithai ki dukanon par sabse zyada bheed hoti hai aur milawat ki khabrein bhi sabse zyada aati hain. Tilanga Ji ka peda 1975 se sirf khoye aur desi ghee se banta hai, isliye Lakshmi puja ka bhog aur mehmaanon ki thali dono bharose se sajti hain.",
    sections: [
      {
        title: "Kab order karein",
        text: "Puja se 2-3 din pehle order kariye. Delivery mein 1-2 din lagte hain aur peda dispatch ke 4-5 din tak achha rehta hai, isliye puja ke din aur uske baad bhi taaza rahega. Dhanteras ke aas-paas courier mein bheed rehti hai, to aakhri din ka intezaar mat kariye.",
      },
      {
        title: "Rishtedaron ko bhejna ho",
        text: "Checkout par jise bhejna hai uska naam, phone aur Bihar ka pata daaliye. Har ghar ke liye alag order kariye, dabba seedha unke darwaze par jayega. Zyada gharon mein bhejna ho to WhatsApp par list bhej dijiye.",
      },
    ],
    faqs: [
      { q: "Diwali par peda kitne din pehle mangaayein?", a: "Puja se 2-3 din pehle. Peda dispatch ke 4-5 din tak achha rehta hai aur Bihar mein 1-2 din mein pahunchta hai." },
      { q: "Kya Diwali ke liye bade order milte hain?", a: "Haan. 2 kg aur 4 kg ke pack site par hain. Isse zyada ho to WhatsApp par ginti aur date bata dijiye." },
    ],
  },
  {
    slug: "chhath",
    name: "Chhath",
    hindi: "छठ पूजा में पेड़ा",
    title: "Chhath Puja par Peda: Tilanga Ji Ka Khoya Peda, Bihar Delivery",
    description:
      "Chhath par ghar aaye rishtedaaron aur parivaar ke liye Sakaddi ka mashahur khoya peda. Desi ghee, haath se bana, Bihar mein 1-2 din mein delivery.",
    heading: "Chhath par parivaar ke liye Sakaddi ka peda",
    intro:
      "Chhath par poora parivaar ghar lautta hai. Thekua aur prasad ghar mein bante hain, par aane-jaane wale rishtedaaron aur padosiyon ka munh meetha karne ke liye mithai bhi chahiye. Bhojpur ka ye peda 1975 se Bihar ke gharon mein yahi kaam karta aaya hai.",
    sections: [
      {
        title: "Ghar par sab vyast ho tab",
        text: "Chhath ke dino mein bazaar jaane ka samay nahi milta. Online order kariye, dabba ghar aa jayega. Ghaat jaane wale din se pehle mangaa lijiye, kyunki un dino courier ki bheed bhi rehti hai.",
      },
      {
        title: "Bahar rehte hain, ghar bhejna hai",
        text: "Delhi, Mumbai ya kahin aur rehte hain aur Chhath par ghar nahi aa paa rahe? Order yahin se kariye aur Bihar mein maa-papa ka pata daaliye. Payment online hoga, dabba unke ghar pahunchega.",
      },
    ],
    faqs: [
      { q: "Kya Chhath par Bihar ke gaon mein bhi delivery hoti hai?", a: "Bihar ke zyada tar pincode par courier jaata hai. Checkout par pincode daalte hi pata chal jayega." },
      { q: "Bihar ke bahar se order kar sakte hain?", a: "Haan, payment kahin se bhi kar sakte hain. Bas delivery ka pata Bihar ka hona chahiye." },
    ],
  },
  {
    slug: "holi",
    name: "Holi",
    hindi: "होली के लिए पेड़ा",
    title: "Holi ke liye Peda: Sakaddi ka Desi Ghee Khoya Peda",
    description:
      "Holi par mehmaanon ke liye Tilanga Ji ka khoya peda. Roz haath se bana, sirf khoya aur desi ghee. Bihar mein 1-2 din mein delivery, online payment.",
    heading: "Holi ke mehmaanon ke liye peda",
    intro:
      "Holi par din bhar log milne aate hain aur har ek ke liye thali mein kuch meetha chahiye. Gujiya ghar mein banti hai, peda Sakaddi se mangaa lijiye. Mehmaan zyada hon to 2 ya 4 kg ka pack lijiye.",
    sections: [
      {
        title: "Rang wale din se pehle mangaayein",
        text: "Holi ke din aur uske ek din pehle courier aksar band ya dheema rehta hai. Isliye 3-4 din pehle order kariye. Peda dispatch ke 4-5 din tak achha rehta hai.",
      },
      {
        title: "Milawat se bachiye",
        text: "Holi ke mausam mein nakli khoye ki khabrein har saal aati hain. Hamare peda mein khoya dukan par hi kadhai mein doodh se banta hai, bazaar se nahi aata.",
      },
    ],
    faqs: [
      { q: "Holi par kitne din pehle order karein?", a: "3-4 din pehle. Holi ke aas-paas courier dheema hota hai." },
      { q: "Holi ke liye kaun sa pack lein?", a: "Ghar ke liye 1 kg, mehmaan zyada hon to 2 ya 4 kg. Isse bada order WhatsApp par bataiye." },
    ],
  },
  {
    slug: "rakhi",
    name: "Rakhi",
    hindi: "राखी पर पेड़ा भेजें",
    title: "Rakhi par Peda Bhejiye: Bhai-Behan ke liye Sakaddi ka Peda",
    description:
      "Raksha Bandhan par bhai ya behan ko Sakaddi ka mashahur khoya peda bhejiye. Online order, Bihar mein seedha ghar par delivery.",
    heading: "Rakhi par meetha, chahe aap door hon",
    intro:
      "Rakhi par mithai ke bina thali adhoori lagti hai. Behan Bihar se door hai ya bhai, dono taraf se Sakaddi ka peda ghar bheja ja sakta hai. Order aap kahin se bhi kariye, dabba Bihar mein unke pate par pahunchega.",
    sections: [
      {
        title: "Gift ki tarah bhejna",
        text: "Checkout par jise bhejna hai uska naam, phone aur pata daaliye. Payment aap karenge, dabba unke ghar jayega.",
      },
      {
        title: "Kab tak order karein",
        text: "Rakhi se 3-4 din pehle. Bihar mein delivery 1-2 din mein hoti hai, par tyohaar ke aas-paas ek din zyada lag sakta hai.",
      },
    ],
    faqs: [
      { q: "Kya main Bihar ke bahar rehkar Rakhi par peda bhej sakta hoon?", a: "Haan. Payment online kahin se bhi ho sakta hai. Delivery ka pata Bihar mein hona chahiye." },
      { q: "Kya dabba gift jaisa lagta hai?", a: "Haan, peda sundar mithai ke dabbe mein pack hota hai, gift dene layak." },
    ],
  },
  {
    slug: "shaadi",
    name: "Shaadi",
    hindi: "शादी और तिलक के लिए पेड़ा",
    title: "Shaadi aur Tilak ke liye Peda: Bulk Order, Sakaddi",
    description:
      "Shaadi, tilak, chheka aur vidai ke liye Tilanga Ji ka khoya peda. Bade order par date ke hisaab se taaza maal. WhatsApp par ginti aur date bataiye.",
    heading: "Shaadi, tilak aur vidai ka peda",
    intro:
      "Bihar ki shaadi mein mithai har rasm mein chalti hai: tilak, chheka, haldi, baraat ka swagat aur vidai. Bade order ke liye pehle se bata dijiye, aapki date ke hisaab se taaza peda banaya jayega.",
    sections: [
      {
        title: "Kitna peda chahiye",
        text: "Mehmaanon ki ginti aur har rasm ke dabbe WhatsApp par bataiye. Dukan bata degi ki kitne kilo lagega, taaki na kam pade na bekaar bache.",
      },
      {
        title: "Kab bataayein",
        text: "Kam se kam 5-7 din pehle WhatsApp par date, ginti aur jagah bata dijiye. Peda roz banta hai, isliye pehle se pata ho to aapke kaam ke din se ek-do din pehle ka taaza maal pack hoga.",
      },
    ],
    faqs: [
      { q: "Shaadi ke liye kitne din pehle batana hota hai?", a: "5-7 din pehle WhatsApp par date aur ginti bata dijiye." },
      { q: "Kya dukan se khud le ja sakte hain?", a: "Haan. Bade order ko Sakaddi wali dukan se khud uthana sabse sasta aur taaza hai. Date pehle bata dijiye." },
    ],
  },
  {
    slug: "bulk-order",
    name: "Bulk order",
    hindi: "थोक और बड़े ऑर्डर",
    title: "Peda Bulk Order: Office, Puja, Bhandara aur Event ke liye",
    description:
      "10 kg, 20 kg ya usse zyada peda chahiye? Office, puja, bhandara, school aur event ke liye Tilanga Ji ka khoya peda. Bihar mein 2-3 din mein courier delivery.",
    heading: "Bada order? Seedhe dukan se",
    intro:
      "Office ki Diwali, ghar ki puja, bhandara, school ka function ya dukan ka udghatan: jab 10, 20 ya usse zyada kilo peda chahiye, to WhatsApp par seedhe dukan se baat kariye. Peda roz haath se banta hai, isliye pehle bataane par aapke din ke liye taaza maal banta hai.",
    sections: [
      {
        title: "Kitne din mein pahunchta hai",
        text: "Courier se 20 kg tak ka parcel Ara, Buxar, Patna, Muzaffarpur, Bhagalpur aur Purnia jaise shehron mein aam taur par 2-3 din mein pahunch jaata hai. Kuch jagah, jaise Gaya ki taraf, zyada din lag sakte hain. Pincode bataiye, hum pehle hi sahi samay bata denge.",
      },
      {
        title: "Sabse jaldi tareeka",
        text: "Ara, Bhojpur aur Patna ki taraf se ho to dukan se khud uthwa lijiye ya apni gaadi bhej dijiye. Sakaddi Ara–Patna highway par hai, isliye ye courier se jaldi aur sasta padta hai.",
      },
    ],
    faqs: [
      { q: "Bulk order mein kitna peda mil sakta hai?", a: "Pehle se bataane par 10, 20 kg ya usse zyada bhi. Ginti aur date WhatsApp par bataiye." },
      { q: "Bulk order par delivery charge kitna hai?", a: "Site par ₹599 se upar ke order par delivery free hai. Bahut bade parcel ke liye WhatsApp par pakka bata denge." },
      { q: "Payment kaise hoga?", a: "Online: UPI, card ya netbanking. Cash on delivery nahi hai." },
    ],
  },
];

export const findOccasion = (slug) => occasions.find((o) => o.slug === slug);
