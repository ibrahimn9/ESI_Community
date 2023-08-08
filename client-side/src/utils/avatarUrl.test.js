import avatarUrl from "./avatarUrl";
import { images } from "../constants";

test("uses the default picture when there is none", () => {
  expect(avatarUrl(undefined)).toBe(images.defaultUserPic);
});

test("keeps a full address", () => {
  expect(avatarUrl("http://localhost:3001/uploads/me.png")).toBe(
    "http://localhost:3001/uploads/me.png"
  );
});

test("builds the Drive address of an older picture id", () => {
  expect(avatarUrl("1AbC")).toBe(
    "https://drive.google.com/uc?export=view&id=1AbC"
  );
});
