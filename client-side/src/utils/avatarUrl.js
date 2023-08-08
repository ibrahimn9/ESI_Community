import { images } from "../constants";

// Profile pictures are stored as a full address. Older accounts hold only a
// Google Drive file id.
const avatarUrl = (pic) => {
  if (!pic) return images.defaultUserPic;
  if (/^https?:\/\//.test(pic)) return pic;
  return `https://drive.google.com/uc?export=view&id=${pic}`;
};

export default avatarUrl;
