// Review photos live on Cloudinary. Each review stores the cloud name and the
// photo's public id; these build the delivery URLs (resized, compressed and
// in the best format for the browser, done by Cloudinary on the fly).

const base = (cloud) => `https://res.cloudinary.com/${cloud}/image/upload`;

export const reviewThumb = (cloud, id, size = 240) => `${base(cloud)}/c_fill,g_auto,w_${size},h_${size},q_auto,f_auto/${id}`;
export const reviewLarge = (cloud, id) => `${base(cloud)}/c_limit,w_1400,h_1400,q_auto,f_auto/${id}`;

export const RATING_WORDS = ["", "Bekaar", "Theek-thaak", "Achha", "Bahut achha", "Zabardast!"];
