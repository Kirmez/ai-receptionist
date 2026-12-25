import { describe, it, expect } from "vitest";
import {
  isAffirmativeConfirmation,
  isNegativeConfirmation,
} from "@/lib/parseConfirmation";

describe("isAffirmativeConfirmation", () => {
  it("matches plain yes-like replies in multiple languages", () => {
    for (const text of ["yes", "yep", "sí", "vale", "confirmo", "oui", "ja", "да"]) {
      expect(isAffirmativeConfirmation(text)).toBe(true);
    }
  });

  it("is case-insensitive and tolerates trailing punctuation", () => {
    expect(isAffirmativeConfirmation("SI!!")).toBe(true);
    expect(isAffirmativeConfirmation("Yes.")).toBe(true);
    expect(isAffirmativeConfirmation("vale,")).toBe(true);
  });

  it("does not match a word followed by an emoji (only whitespace/punctuation trail is tolerated)", () => {
    // Documents actual behavior, not necessarily desirable — a bare "👍"
    // reaction is common in real chat and arguably should count as a yes,
    // but that's a product decision for a follow-up, not something this
    // test suite should silently paper over.
    expect(isAffirmativeConfirmation("vale 👍")).toBe(false);
  });

  it("does not match a longer message that merely contains a yes-like word", () => {
    // Real-world regression case: a new request that happens to contain
    // "sí" or "yes" as a normal word should NOT be treated as confirming
    // a previously proposed appointment.
    expect(
      isAffirmativeConfirmation("sí quiero cambiar la hora a las 13:00"),
    ).toBe(false);
  });

  it("does not match a negative reply", () => {
    expect(isAffirmativeConfirmation("no")).toBe(false);
  });
});

describe("isNegativeConfirmation", () => {
  it("matches plain no-like replies in multiple languages", () => {
    for (const text of ["no", "cancel", "cancela", "non", "nein", "нет"]) {
      expect(isNegativeConfirmation(text)).toBe(true);
    }
  });

  it("does not match a longer message that merely contains 'no'", () => {
    // The classic case this function's design doc calls out.
    expect(
      isNegativeConfirmation(
        "no quiero cancelar mi cita anterior, mejor a las 13:00",
      ),
    ).toBe(false);
  });

  it("does not match an affirmative reply", () => {
    expect(isNegativeConfirmation("sí")).toBe(false);
  });
});

describe("Ukrainian 'так' / 'ні'", () => {
  const user = (content: string) => ({ role: "user" as const, content });
  const assistant = (content: string) => ({ role: "assistant" as const, content });
  const confirms = (text: string, ...earlier: ReturnType<typeof user | typeof assistant>[]) =>
    isAffirmativeConfirmation(text, [...earlier, user(text)]);

  const UKRAINIAN = [user("Добрий день, хочу записатися"), assistant("Підтверджуєте запис?")];
  const RUSSIAN = [user("Здравствуйте, хочу записаться"), assistant("Подтверждаете запись?")];

  const YES = ["так", "Так", "так!", "Так.", "так, підтверджую", "Так, звісно", "так, все вірно"];
  const NOT_YES = [
    "Так, подождите",
    "Так а сколько стоит?",
    "Так, а скільки коштує?",
    "Так, але краще о 13:00",
    "Так?",
    "не так",
    "такий",
  ];

  it.each(YES)("'%s' confirms in a Ukrainian conversation", (text) => {
    expect(confirms(text, ...UKRAINIAN)).toBe(true);
  });

  it.each([...YES, ...NOT_YES])("'%s' never confirms in a Russian conversation", (text) => {
    expect(confirms(text, ...RUSSIAN)).toBe(false);
  });

  it.each(NOT_YES)("'%s' doesn't confirm in a Ukrainian conversation either", (text) => {
    expect(confirms(text, ...UKRAINIAN)).toBe(false);
  });

  it("follows the current language when the customer switches", () => {
    expect(confirms("так", ...UKRAINIAN, ...RUSSIAN)).toBe(false);
    expect(confirms("так", ...RUSSIAN, ...UKRAINIAN)).toBe(true);
  });

  it("needs the AI's Ukrainian reply when the customer's language is uncertain", () => {
    const unsure = user("Нужна чистка лица");
    expect(confirms("так", ...UKRAINIAN, unsure, assistant("Вы подтверждаете запись?"))).toBe(false);
    expect(confirms("так", user("28/12 о 10:00 ботокс, Марія"), assistant("Підтверджуєте її?"))).toBe(true);
  });

  it("doesn't confirm in other languages or without the conversation", () => {
    expect(confirms("так", user("Hola, quiero una cita"))).toBe(false);
    expect(isAffirmativeConfirmation("так")).toBe(false);
  });

  it("'ні' and 'ні, дякую' decline, longer messages don't", () => {
    for (const text of ["ні", "Ні!", "ні, дякую", "Ні дякую."]) {
      expect(isNegativeConfirmation(text)).toBe(true);
    }
    expect(isNegativeConfirmation("ні, краще о 13:00")).toBe(false);
  });

  it("Russian 'да' and 'нет' still work", () => {
    expect(confirms("да", ...RUSSIAN)).toBe(true);
    expect(isNegativeConfirmation("нет")).toBe(true);
  });
});
