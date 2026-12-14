import test from "node:test";
import assert from "node:assert/strict";
import { buildReport } from "../agents/researchReport.js";

test("omitted synthesis entry keeps the selected place and its retrieved citations", () => {
    const result = buildReport('{"attractions":[]}', [{ name: "Fort", latitude: null }], [
        { title: "Visit the Fort", content: "", id: "S1", url: "https://example.org/fort" }]);
    assert.equal(result.attractions[0].latitude, null);
    assert.match(result.answer, /example.org\/fort/);
    assert.match(result.answer, /boundary/);
});

test("unreadable synthesis gives an explicit research error", () => {
    assert.throws(() => buildReport("oops", [], []), /unreadable/);
});
