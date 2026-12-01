from pathlib import Path
import json,re,hashlib,datetime
root=Path('/opt/ogzprime/OGZPMLV2')
out=Path(__file__).resolve().parent
inventory=json.loads((out/'source-inventory.json').read_text())
rules={
 'pid_consumers':r'getPIDController|new PIDController|onTradeClose\(|getPositionMultiplier\(|getRegimeBoostAdjustment\(|getTrailMultiplier\(',
 'pine_callers':r'PineRuntime|pine-transpiler|SmartMoneySweep-v4',
 'ml_connections':r'MLPredictor|MLConfidence|tensorflow|brain\.js|NeuralNetwork|machineLearning|enableML|dynamicPositionSizer',
 'aggregation_calls':r'\.aggregate\(|CandleAggregator',
 'trai_readonly_tool_calls':r'runReadOnlyTool\(|\.tools\.run\(',
 'customer_fulfillment':r'checkout.session.completed|customer.subscription|stripe.webhooks|constructEvent|entitlement|provision|license',
 'bot_state_delivery':r'broadcastToDashboard|state_update|buildBotStateFrame',
}
files=[];results={k:[] for k in rules}
for record in inventory:
 p=root/record['path']
 if p.suffix not in {'.js','.cjs','.mjs','.ts','.html','.json','.sh','.py'}:continue
 raw=p.read_bytes();lines=raw.decode('utf8',errors='replace').splitlines()
 files.append({'path':record['path'],'sha256':hashlib.sha256(raw).hexdigest(),'total_lines':len(lines)})
 for name,pattern in rules.items():
  for i,line in enumerate(lines,1):
   if re.search(pattern,line):results[name].append({'path':record['path'],'line':i,'text':line})
data={'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'method':'text regex across explicitly inventoried current source, includes comments and strings; matches are routing evidence, not automatic caller proof','rules':rules,'files':files,'results':results}
(out/'caller-searches.json').write_text(json.dumps(data,indent=2)+'\n')
for name,matches in results.items():
 print(name,len(matches))
 if name in {'pid_consumers','ml_connections','pine_callers','aggregation_calls','trai_readonly_tool_calls','customer_fulfillment'}:
  for row in matches:print(f"{row['path']}:{row['line']}: {row['text']}")
