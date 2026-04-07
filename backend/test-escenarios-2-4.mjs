import { PGlite } from '@electric-sql/pglite';
import path from 'path';
import os from 'os';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import { BELLA_TOOLS, executeToolCall } from './bella-tools.js';

dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const runtimeRoot = path.join(os.homedir(), 'Reporter');
const storageDir = path.join(runtimeRoot, 'data');
const dbPath = path.join(storageDir, 'reporter-db');
const pool = new PGlite(dbPath);

function displayGeo(obj) {
  const codes = {
    '13401': { comuna: 'San Bernardo', region: 'Región Metropolitana' },
    '13114': { comuna: 'Las Condes', region: 'Región Metropolitana' }
  };
  return codes[obj.comuna_code] || { comuna: obj.comuna_code, region: 'Sin región' };
}

const SYSTEM_PROMPT = 'Eres BELLA. NUNCA inventes datos. Usa las tools disponibles.';

async function runTest(scenario, userMessage) {
  console.log(`\n═══════════════════════════════════════════════════════`);
  console.log(`ESCENARIO ${scenario}`);
  console.log(`═══════════════════════════════════════════════════════\n`);
  console.log(`👤 Usuario: "${userMessage}"\n`);
  
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userMessage }
  ];
  
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages,
    tools: BELLA_TOOLS
  });
  
  let assistant = completion.choices[0].message;
  
  if (assistant.tool_calls && assistant.tool_calls.length > 0) {
    const toolMessages = [assistant];
    
    for (const toolCall of assistant.tool_calls) {
      console.log('🔧 Tool ejecutada:', toolCall.function.name);
      console.log('📥 Argumentos:', toolCall.function.arguments, '\n');
      
      const args = JSON.parse(toolCall.function.arguments);
      
      // Mostrar query SQL
      if (toolCall.function.name === 'get_incidents_summary') {
        let whereSql = '';
        if (args.comuna_code) whereSql += `WHERE comuna_code = '${args.comuna_code}'`;
        if (args.status) whereSql += `${whereSql ? ' AND' : 'WHERE'} status = '${args.status}'`;
        console.log('📊 Query SQL ejecutada:');
        console.log(`SELECT COUNT(*) FROM incidents ${whereSql}\n`);
      }
      
      if (toolCall.function.name === 'get_actions_summary') {
        console.log('📊 Query SQL ejecutada:');
        console.log(`SELECT COUNT(*) FILTER (WHERE due_date < CURRENT_DATE) FROM corrective_actions\n`);
      }
      
      const toolResult = await executeToolCall(
        toolCall.function.name,
        args,
        pool,
        displayGeo
      );
      
      console.log('📤 Output crudo de la tool:');
      console.log(JSON.stringify(toolResult, null, 2), '\n');
      
      toolMessages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult)
      });
    }
    
    const finalCompletion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [...messages, ...toolMessages]
    });
    
    assistant = finalCompletion.choices[0].message;
  }
  
  console.log('✅ Respuesta final de BELLA:');
  console.log(assistant.content);
  console.log('');
}

// ESCENARIO 2: Filtro territorial
await runTest(2, '¿Qué pasa en San Bernardo?');

// ESCENARIO 3: Alertas críticas
await runTest(3, '¿Hay alertas críticas activas?');

// ESCENARIO 4: Planes vencidos
await runTest(4, '¿Hay planes vencidos?');

console.log('\n═══════════════════════════════════════════════════════');
console.log('✅ ESCENARIOS 2-4 COMPLETADOS');
console.log('═══════════════════════════════════════════════════════');

process.exit(0);
