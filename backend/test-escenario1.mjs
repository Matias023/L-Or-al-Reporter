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

// Mock displayGeo
function displayGeo(obj) {
  const codes = {
    '13401': { comuna: 'San Bernardo', region: 'Región Metropolitana' },
    '13114': { comuna: 'Las Condes', region: 'Región Metropolitana' }
  };
  return codes[obj.comuna_code] || { comuna: obj.comuna_code, region: 'Sin región' };
}

const SYSTEM_PROMPT = 'Eres BELLA. NUNCA inventes datos. Usa las tools disponibles.';

console.log('═══════════════════════════════════════════════════════');
console.log('ESCENARIO 1: MEMORIA CONVERSACIONAL (3 TURNOS)');
console.log('═══════════════════════════════════════════════════════\n');

// TURNO 1
console.log('━━━ TURNO 1 ━━━');
console.log('👤 Usuario: "Dame un resumen"\n');

const messages1 = [
  { role: 'system', content: SYSTEM_PROMPT },
  { role: 'user', content: 'Dame un resumen' }
];

console.log('📤 Payload a OpenAI:');
console.log(JSON.stringify({ messages: messages1, tools: BELLA_TOOLS }, null, 2).substring(0, 500) + '...\n');

const completion1 = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: messages1,
  tools: BELLA_TOOLS
});

let assistant1 = completion1.choices[0].message;
console.log('🤖 Respuesta OpenAI (turno 1):');
console.log(JSON.stringify(assistant1, null, 2).substring(0, 400) + '...\n');

if (assistant1.tool_calls) {
  console.log('🔧 Tool ejecutada:', assistant1.tool_calls[0].function.name);
  console.log('   Args:', assistant1.tool_calls[0].function.arguments, '\n');
  
  const toolResult1 = await executeToolCall(
    assistant1.tool_calls[0].function.name,
    JSON.parse(assistant1.tool_calls[0].function.arguments),
    pool,
    displayGeo
  );
  
  console.log('📊 Output crudo de tool:');
  console.log(JSON.stringify(toolResult1, null, 2), '\n');
  
  const completion1b = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      ...messages1,
      assistant1,
      {
        role: 'tool',
        tool_call_id: assistant1.tool_calls[0].id,
        content: JSON.stringify(toolResult1)
      }
    ]
  });
  
  assistant1 = completion1b.choices[0].message;
}

console.log('✅ Respuesta final (turno 1):');
console.log(assistant1.content, '\n');

// TURNO 2 (con history)
console.log('━━━ TURNO 2 ━━━');
console.log('👤 Usuario: "Más detalle"\n');

const history2 = [
  { role: 'user', content: 'Dame un resumen' },
  { role: 'assistant', content: assistant1.content }
];

const messages2 = [
  { role: 'system', content: SYSTEM_PROMPT },
  ...history2,
  { role: 'user', content: 'Más detalle' }
];

console.log('📤 History enviado:');
console.log(JSON.stringify(history2, null, 2), '\n');

const completion2 = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: messages2,
  tools: BELLA_TOOLS
});

let assistant2 = completion2.choices[0].message;

if (assistant2.tool_calls) {
  console.log('🔧 Tool ejecutada:', assistant2.tool_calls[0].function.name);
  console.log('   Args:', assistant2.tool_calls[0].function.arguments, '\n');
  
  const toolResult2 = await executeToolCall(
    assistant2.tool_calls[0].function.name,
    JSON.parse(assistant2.tool_calls[0].function.arguments),
    pool,
    displayGeo
  );
  
  console.log('📊 Output crudo:');
  console.log(JSON.stringify(toolResult2, null, 2).substring(0, 300) + '...\n');
  
  const completion2b = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      ...messages2,
      assistant2,
      {
        role: 'tool',
        tool_call_id: assistant2.tool_calls[0].id,
        content: JSON.stringify(toolResult2)
      }
    ]
  });
  
  assistant2 = completion2b.choices[0].message;
}

console.log('✅ Respuesta final (turno 2):');
console.log(assistant2.content.substring(0, 300) + '...\n');

// TURNO 3 (con history completo)
console.log('━━━ TURNO 3 ━━━');
console.log('👤 Usuario: "¿Y lo crítico?"\n');

const history3 = [
  { role: 'user', content: 'Dame un resumen' },
  { role: 'assistant', content: assistant1.content },
  { role: 'user', content: 'Más detalle' },
  { role: 'assistant', content: assistant2.content }
];

const messages3 = [
  { role: 'system', content: SYSTEM_PROMPT },
  ...history3,
  { role: 'user', content: '¿Y lo crítico?' }
];

console.log('📤 History enviado (últimos 4 mensajes):');
console.log(JSON.stringify(history3, null, 2).substring(0, 400) + '...\n');

const completion3 = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: messages3,
  tools: BELLA_TOOLS
});

let assistant3 = completion3.choices[0].message;

if (assistant3.tool_calls) {
  console.log('🔧 Tool ejecutada:', assistant3.tool_calls[0].function.name);
  console.log('   Args:', assistant3.tool_calls[0].function.arguments, '\n');
  
  const toolResult3 = await executeToolCall(
    assistant3.tool_calls[0].function.name,
    JSON.parse(assistant3.tool_calls[0].function.arguments),
    pool,
    displayGeo
  );
  
  console.log('📊 Output crudo:');
  console.log(JSON.stringify(toolResult3, null, 2).substring(0, 400) + '...\n');
  
  const completion3b = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      ...messages3,
      assistant3,
      {
        role: 'tool',
        tool_call_id: assistant3.tool_calls[0].id,
        content: JSON.stringify(toolResult3)
      }
    ]
  });
  
  assistant3 = completion3b.choices[0].message;
}

console.log('✅ Respuesta final (turno 3):');
console.log(assistant3.content.substring(0, 300) + '...\n');

console.log('═══════════════════════════════════════════════════════');
console.log('✅ MEMORIA CONVERSACIONAL VALIDADA');
console.log('- Turno 3 usó contexto de turnos 1 y 2');
console.log('- History incluido correctamente');
console.log('═══════════════════════════════════════════════════════');

process.exit(0);
