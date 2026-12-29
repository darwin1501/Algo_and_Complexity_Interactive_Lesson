// The execution service runs Java remotely. Credentials stay in the server process.
export async function executeJava(code, stdin = '', { env = process.env, fetchImpl = fetch } = {}) {
  if (typeof code !== 'string' || !code.trim() || Buffer.byteLength(code, 'utf8') > 40000)
    return { status:400, body:{ error:'Enter Java source of at most 40 KB.' } };
  if (typeof stdin !== 'string' || Buffer.byteLength(stdin, 'utf8') > 4000)
    return { status:400, body:{ error:'Standard input must be at most 4 KB.' } };
  if (!env.JDOODLE_CLIENT_ID || !env.JDOODLE_CLIENT_SECRET)
    return { status:503, body:{ error:'Java execution is not configured on this server.' } };

  try {
    const response = await fetchImpl('https://api.jdoodle.com/v1/execute', {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({
        clientId:env.JDOODLE_CLIENT_ID,
        clientSecret:env.JDOODLE_CLIENT_SECRET,
        script:code, stdin, language:'java', versionIndex:'4'
      }),
      signal:AbortSignal.timeout(22000)
    });
    if (response.status === 429)
      return { status:429, body:{ error:'The JDoodle execution allowance has been reached. Try again later.' } };
    if (!response.ok) return { status:502, body:{ error:'JDoodle could not accept the execution request.' } };
    const result = await response.json();
    if (result.error || (result.statusCode && Number(result.statusCode) !== 200))
      return { status:502, body:{ error:'JDoodle could not complete the execution request.' } };
    const output = typeof result.output === 'string' ? result.output : '';
    const compilationError = /(?:^|\n).*\.java:\d+:\s*error:|compilation error|error: (?:class|cannot find symbol|';' expected|illegal start)/i.test(output);
    return { status:200, body:{
      output:output.length > 100000 ? output.slice(0, 100000) + '\n[Output truncated]' : output,
      programStatus:compilationError ? 'compile-error' : /time limit exceeded|execution timed out|process killed/i.test(output) ? 'timeout' : /Exception in thread "|StackOverflowError|OutOfMemoryError/.test(output) ? 'runtime-error' : 'output',
      cpuTime:result.cpuTime ?? null,
      memory:result.memory ?? null
    } };
  } catch (error) {
    return { status:504, body:{ error:error.name === 'TimeoutError' || error.name === 'AbortError'
      ? 'The execution request timed out. Try a smaller input.'
      : 'Could not connect to JDoodle. Try again later.' } };
  }
}
