const { google } = require("googleapis")
const fs = require("fs")
const config = require("./config")

const authenticateGoogle = () => {
    const auth = new google.auth.GoogleAuth({
        keyFile: config.DRIVE_KEY_FILE,
        scopes: "https://www.googleapis.com/auth/drive",
    });
    return auth;
};

const uploadToGoogleDrive = async (file, auth) => {
    if (!file) {
        throw new Error('No file provided');
    }
    const fileMetadata = {
        name: file.originalname,
        parents: [config.DRIVE_UPLOAD_FOLDER_ID],
    };

    const media = {
        mimeType: file.mimetype,
        body: fs.createReadStream(file.path),
    };

    const driveService = google.drive({ version: "v3", auth });

    const response = await driveService.files.create({
        requestBody: fileMetadata,
        media: media,
        fields: "id, webViewLink, webContentLink",
    });
    const fileId = response.data.id;
    await driveService.permissions.create({
        fileId: fileId,
        requestBody: {
            role: "reader",
            type: "anyone",
        },
    });
    return response.data;
};

module.exports = {
    authenticateGoogle,
    uploadToGoogleDrive,
}