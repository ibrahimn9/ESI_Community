const mockList = jest.fn();
const mockGet = jest.fn();
const mockCreate = jest.fn();

jest.mock("googleapis", () => ({
  google: {
    auth: { GoogleAuth: jest.fn() },
    drive: () => ({
      files: { list: mockList, get: mockGet, create: mockCreate },
    }),
  },
}));
jest.mock("axios", () => jest.fn(async () => ({ data: "stream" })));

const axios = require("axios");
const drive = require("../../utils/upload_file_to_folder");

const found = (id) => ({ data: { files: [{ id }] } });
const none = { data: { files: [] } };

beforeEach(() => jest.clearAllMocks());

describe("find_folder_by_name", () => {
  test("walks year / semester / module / folder", async () => {
    mockList
      .mockResolvedValueOnce(found("year"))
      .mockResolvedValueOnce(found("semester"))
      .mockResolvedValueOnce(found("module"))
      .mockResolvedValueOnce(found("folder"));

    const id = await drive.find_folder_by_name(
      "1CPI",
      "S1",
      "Système d'exploitation",
      "TD",
      "auth"
    );

    expect(id).toBe("folder");
    expect(mockList.mock.calls[2][0].q).toContain(
      "name='Système d\\'exploitation' and 'semester' in parents"
    );
  });

  test("names the missing folder", async () => {
    mockList.mockResolvedValueOnce(found("year")).mockResolvedValueOnce(none);
    await expect(
      drive.find_folder_by_name("1CPI", "S3", "Analyse", "TD", "auth")
    ).rejects.toThrow("No folder found for 1CPI/S3");
  });
});

describe("uploadFileToDrive", () => {
  test("copies the shared file into the folder", async () => {
    mockGet.mockResolvedValue({
      data: { name: "td.pdf", mimeType: "application/pdf" },
    });
    mockCreate.mockResolvedValue({ data: { id: "copy" } });
    const url =
      "https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view";

    await drive.uploadFileToDrive(url, "folder");

    expect(axios).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://drive.google.com/uc?id=1aBcDeFgHiJkLmNoPqRsTuVwXyZ&export=download",
      })
    );
    expect(mockCreate.mock.calls[0][0].resource).toEqual({
      name: "td.pdf",
      mimeType: "application/pdf",
      parents: ["folder"],
    });
  });

  test("refuses a link without a Drive file id", async () => {
    await expect(
      drive.uploadFileToDrive("http://localhost:3001/uploads/a.pdf", "folder")
    ).rejects.toThrow("Invalid URL format");
  });
});
