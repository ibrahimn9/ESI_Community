const googleDrive = require("../googleDrive");

// Uploads to the Drive folder and shares the file with anyone who has the link.
const save = async (file) => {
  const auth = googleDrive.authenticateGoogle();
  const data = await googleDrive.uploadToGoogleDrive(file, auth);
  return {
    url: data.webViewLink,
    imageUrl: `https://drive.google.com/uc?export=view&id=${data.id}`,
  };
};

module.exports = { save };
