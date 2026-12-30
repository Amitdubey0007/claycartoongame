// Keep the default suite in sync with the individual npm test commands.
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const {scripts}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const suites=Object.keys(scripts).filter(name=>name.startsWith('test:'));
const failed=[];
for(const suite of suites){
  const result=spawnSync(process.execPath,[process.env.npm_execpath,'run',suite],{stdio:'inherit'});
  if(result.status!==0)failed.push(suite);
}
console.log(`${suites.length-failed.length}/${suites.length} test suites passed.`);
if(failed.length){
  console.error('Failed suites',failed);
  process.exitCode=1;
}
