#!/bin/bash
export PATH="$HOME/.nvm/versions/node/v22.22.3/bin:$PATH"
cd /Users/wilson/Documents/Code/dsh-agent-deck
C=/Users/wilson/Documents/Code/.npm-cache
for entry in "amp:@sourcegraph/amp:amp" "goose:goose-cli:goose" "qwen:@qwen-code/qwen-code:qwen" "iflow:iflow-cli:iflow" "cursor:cursor-agent:cursor-agent" "crush:crush:crush" "droid:droid:droid" "antigravity:antigravity-cli:antigravity"; do
  id="${entry%%:*}"; rest="${entry#*:}"; pkg="${rest%%:*}"; bin="${rest#*:}"
  prefix=".agents-probe/$id"
  npm install --no-audit --no-fund --prefix "$prefix" --cache "$C" "$pkg" >/dev/null 2>&1
  B="$prefix/node_modules/.bin/$bin"
  if [ -x "$B" ]; then
    echo "=== $id installed ==="
    node -e "
const {spawn}=require('child_process');
const p=spawn('$B',['acp'],{stdio:['pipe','pipe','pipe']});
let out='';
p.stdout.on('data',d=>{out+=d;
  if(out.includes('"result"')){console.log('$id ACP-OK');p.kill();process.exit(0);}
});
p.stderr.on('data',d=>{out+=d;});
p.stdin.write(JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:1,clientCapabilities:{}}})+'\n');
setTimeout(()=>{console.log('$id ACP-FAIL '+out.slice(0,120).replace(/\n/g,' '));p.kill();process.exit(0)},6000);
" 2>&1 | tail -1
  else
    echo "=== $id INSTALL-FAIL ==="
  fi
done
