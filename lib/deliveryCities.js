// Cities with their own delivery page (/delivery/<slug>). Every page needs
// something true that is particular to that city — near-identical pages made
// by swapping the city name are treated as spam by Google.
// Delivery times must match lib/shipping.js.
export const deliveryCities = [
  {
    slug: "ara",
    name: "Ara",
    title: "Ara mein Peda Delivery: Tilanga Ji Ka Peda",
    description: "Ara aur Bhojpur mein Tilanga Ji ka khoya peda ghar baithe mangaiye. Same day se next day delivery. UPI ya card se online payment. Ya seedhe Sakaddi wali dukan par aaiye.",
    heading: "Ara mein Tilanga Ji ka peda",
    intro:
      "Dukan Ara–Patna highway par Sakaddi Bazaar mein hai, isi Bhojpur zile mein. Isliye Ara ke order sabse jaldi pahunchte hain: jis din packing, usi din ya agle din delivery.",
    sections: [
      {
        title: "Ghar mangaayein ya dukan aayein?",
        text: "Ara wale dono kar sakte hain. Patna ki taraf nikle hain to highway par Sakaddi mein rukiye, taaza peda counter se lijiye. Ghar par puja, mehmaan ya shaadi ka kaam hai to online order kariye, dabba pack hokar pahunch jayega.",
      },
      {
        title: "Shaadi, tilak aur puja ke bade order",
        text: "Zyada dabbe chahiye to pehle WhatsApp par date aur ginti bata dijiye. Peda roz banta hai, isliye pehle se pata ho to aapke din ke hisaab se taaza maal taiyaar rakha ja sakta hai.",
      },
    ],
    faqs: [
      { q: "Ara mein peda kitne din mein milta hai?", a: "Ara aur Bhojpur mein same day se next day. Din ka order jitni jaldi, utna achha: shaam 4 baje se pehle ke order usi din nikalte hain." },
      { q: "Kya Ara mein cash on delivery hai?", a: "Nahi. Checkout par UPI, card, netbanking ya wallet se online pay kariye. Payment Razorpay se surakshit hota hai." },
    ],
  },
  {
    slug: "patna",
    name: "Patna",
    title: "Patna mein Peda Delivery: Sakaddi Ka Mashahur Peda",
    description: "Patna mein Sakaddi ka mashahur khoya peda online order kariye. Desi ghee, roz haath se bana, 1-2 din mein delivery. UPI, card ya netbanking se online payment.",
    heading: "Patna mein Sakaddi ka mashahur peda",
    intro:
      "Ara–Patna highway par safar karne wale 1975 se Sakaddi mein ruk kar ye peda lete aaye hain. Ab iske liye safar zaroori nahi: dabba dukan se taaza pack hokar Patna mein aapke ghar aata hai.",
    sections: [
      {
        title: "Courier se aakar bhi taaza kaise?",
        text: "Peda jis din banta hai, usi din dabbe mein pack hota hai. Patna pahunchne mein 1-2 din lagte hain aur peda dispatch ke 4-5 din tak achha rehta hai, yaani khaane ke liye aapke paas do-teen din aaram se bachte hain. Dabba milte hi thandi, sookhi jagah par rakhiye.",
      },
      {
        title: "Patna se gift bhejna ho",
        text: "Checkout par jise bhejna hai uska naam, phone aur Bihar ka pata daaliye aur online pay kar dijiye. Dabba seedha unke ghar jayega. Delivery abhi sirf Bihar ke andar hai.",
      },
    ],
    faqs: [
      { q: "Patna mein peda kitne din mein pahunchta hai?", a: "Dispatch ke baad 1-2 din mein. Shaam 4 baje se pehle ka order usi din nikalta hai." },
      { q: "Kya Patna mein aapki dukan hai?", a: "Nahi. Dukan ek hi hai, Sakaddi Bazaar mein, Ara–Patna highway par. Patna mein online order se delivery hoti hai." },
    ],
  },
];

export const findDeliveryCity = (slug) => deliveryCities.find((c) => c.slug === slug);
