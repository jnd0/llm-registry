import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../src/lib/page-request.js";
const onRequest = (context) =>
  handleRequest(context, (id) => (id === "gpt-5-5" ? "/models/openai/gpt-5.5" : "/model/" + id));

test("only linked old model paths redirect, preserving the workload", () => {
  for (const suffix of ["", "/", ".html"]) {
    const res = onRequest({
      request: new Request("https://llm-registry.com/model/gpt-5-5" + suffix + "?input=3"),
    });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get("location"), "https://llm-registry.com/models/openai/gpt-5.5?input=3");
  }
  assert.equal(
    onRequest({ request: new Request("https://llm-registry.com/model/o1"), next: () => "asset" }),
    "asset",
  );
});

test("only production aliases redirect and preserve deep links", () => {
  for (const host of ["www.llm-registry.com", "llm-registry.pages.dev"]) {
    const response = onRequest({ request: new Request("https://" + host + "/benchmark/mrcr-v2?q=a%20b") });
    assert.equal(response.status, 301);
    assert.equal(response.headers.get("location"), "https://llm-registry.com/benchmark/mrcr-v2?q=a%20b");
  }
  for (const host of ["llm-registry.com", "trial.llm-registry.pages.dev"]) {
    assert.equal(onRequest({ request: new Request("https://" + host), next: () => "asset" }), "asset");
  }
});

test("actions accept only same-origin named posts and store no URL or user input", () => {
  const events = [];
  const env = { ACTIONS: { writeDataPoint: (point) => events.push(point) } };
  const origin = "https://llm-registry.com";
  const send = (path, method, from = origin) =>
    onRequest({
      env,
      request: new Request(origin + "/events/" + path, { method, headers: { Origin: from } }),
    }).status;
  assert.equal(send("share", "GET"), 400);
  assert.equal(send("csv", "POST", "https://example.com"), 400);
  assert.equal(send("other", "POST"), 400);
  for (const action of ["csv", "sponsor", "share"]) assert.equal(send(action + "?q=private", "POST"), 204);
  assert.deepEqual(
    events,
    ["csv", "sponsor", "share"].map((action) => ({ blobs: [action], doubles: [1] })),
  );
});
