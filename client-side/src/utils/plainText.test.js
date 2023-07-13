import plainText from "./plainText";

test("drops HTML tags from saved notifications", () => {
  expect(plainText("you got <span className='b'>+3 XP</span> for that")).toBe(
    "you got +3 XP for that"
  );
});

test("never returns markup that could run a script", () => {
  expect(plainText('<img src=x onerror="alert(1)">hi')).toBe("hi");
});

test("accepts a missing value", () => {
  expect(plainText()).toBe("");
});
