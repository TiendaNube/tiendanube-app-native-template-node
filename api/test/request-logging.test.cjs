const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const morgan = require("morgan");
const { requestLogFormat } = require("../src/config/request-logging");

for (const [name, url, expectedPath] of [
  ["OAuth callback", "/auth/install?code=fake-code&state=fake-state", "/auth/install"],
  ["unrecognized and repeated parameters", "/products?x=fake&x=other", "/products"],
  ["encoded path without a query", "/products/a%20b", "/products/a%20b"],
]) {
  test(`access log records only the path for ${name}`, () => {
    const req = Object.assign(Object.create(express.request), {
      method: "GET", url, originalUrl: url,
    });
    const line = morgan.compile(requestLogFormat)(morgan, req, {
      headersSent: true, statusCode: 200, getHeader: () => "12",
    });
    assert.equal(line, `GET ${expectedPath} 200 12 - - ms`);
  });
}
