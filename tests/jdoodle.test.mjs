import test from 'node:test';
import assert from 'node:assert/strict';
import { executeJava } from '../lib/jdoodle.js';

const env = { JDOODLE_CLIENT_ID:'test-id', JDOODLE_CLIENT_SECRET:'test-secret' };

test('validates input and reports missing configuration', async () => {
  assert.equal((await executeJava('', '', {env})).status, 400);
  assert.equal((await executeJava('x'.repeat(40001), '', {env})).status, 400);
  assert.equal((await executeJava('class Main {}', 'x'.repeat(4001), {env})).status, 400);
  assert.equal((await executeJava('class Main {}', '', {env:{}})).status, 503);
});

test('sends Java to JDoodle and returns output and metrics', async () => {
  const fetchImpl = async (url, options) => {
    assert.equal(url, 'https://api.jdoodle.com/v1/execute');
    const request = JSON.parse(options.body);
    assert.equal(request.clientId, env.JDOODLE_CLIENT_ID);
    assert.equal(request.clientSecret, env.JDOODLE_CLIENT_SECRET);
    assert.equal(request.language, 'java');
    assert.equal(request.versionIndex, '4');
    assert.equal(request.script, 'class Main {}');
    assert.equal(request.stdin, 'hello');
    return {ok:true, status:200, json:async () => ({statusCode:200, output:'Hello', cpuTime:'0.02', memory:'123'})};
  };
  const result = await executeJava('class Main {}', 'hello', {env, fetchImpl});
  assert.deepEqual(result, {status:200, body:{output:'Hello', programStatus:'output', cpuTime:'0.02', memory:'123'}});
});

test('returns compiler output and handles service failures', async () => {
  const compile = await executeJava('bad', '', {env, fetchImpl:async () => ({
    ok:true, status:200, json:async () => ({statusCode:200, output:'Main.java:1: error: illegal start of expression'})
  })});
  assert.equal(compile.body.programStatus, 'compile-error');
  assert.match(compile.body.output, /illegal start/);
  const limited = await executeJava('class Main {}', '', {env, fetchImpl:async () => ({status:429, ok:false})});
  assert.equal(limited.status, 429);
  const unavailable = await executeJava('class Main {}', '', {env, fetchImpl:async () => {throw Error('offline')}});
  assert.equal(unavailable.status, 504);
});
