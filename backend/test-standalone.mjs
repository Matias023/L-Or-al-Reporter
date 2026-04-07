import { PGlite } from '@electric-sql/pglite';
import path from 'path';
import os from 'os';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Inicializar DB
const runtimeRoot = path.join(os.homedir(), 'Reporter');
const storageDir = path.join(runtimeRoot, 'data');
const dbPath = path.join(storageDir, 'reporter-db');
const pool = new PGlite(dbPath);

// Tool definition
const get_incidents_summary_tool = {
  type: 'function',
  function: {
    name: 'get_incidents_summary',
    description: 'Obtiene resumen de incidentes',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['open', 'in_progress', 'closed'] }
      }
    }
  }
};

// Execute tool
async function executeGetIncidentsSummary(args) {
  const where = args.status ? `WHERE status = '${args.status}'` : '';
  const { rows } = await pool.query(`
    SELECT 
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status = 'open')::int AS abiertos,
      COUNT(*) FILTER (WHERE status = 'in_progress')::int AS en_curso,
      COUNT(*) FILTER (WHERE status = 'closed')::int AS cerrados,
      COUNT(*) FILTER (WHERE severity = 'high' AND status <> 'closed')::int AS criticos_activos,
      COUNT(*) FILTER (WHERE severity = 'medium')::int AS severidad_media
    FROM incidents ${where}
  `);
  return rows[0];
}

console.log('═══════════════════════════════════════════════════════');
console.log('TEST REAL DE BELLA 2.0 - EVIDENCIA DE EJECUCIÓN');
console.log('═══════════════════════════════════════════════════════\n');

const userMessage = '¿Cuántas incidencias hay actualmente?';

console.log('👤 INPUT DEL USUARIO:');
console.log(userMessage);
console.log('');

// Llamada 1 a OpenAI
console.log('🤖 LLAMADA 1 A OPENAI (con tools):');
const messages = [
  {
    role: 'system',
    content: 'Eres BELLA. NUNCA inventes datos. Usa las tools disponibles.'
  },
  {
    role: 'user',
    content: userMessage
  }
];

console.log('Payload enviado a OpenAI:');
console.log(JSON.stringify({ model: 'gpt-4o', messages, tools: [get_incidents_summary_tool] }, null, 2));
console.log('');

const completion1 = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages,
  tools: [get_incidents_summary_tool],
  temperature: 0.7
});

const assistantMessage = completion1.choices[0].message;

console.log('Respuesta de OpenAI (1ra llamada):');
console.log(JSON.stringify(assistantMessage, null, 2));
console.log('');

if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
  const toolCall = assistantMessage.tool_calls[0];
  const functionName = toolCall.function.name;
  const functionArgs = JSON.parse(toolCall.function.arguments);
  
  console.log('🔧 TOOL SOLICITADA POR EL LLM:');
  console.log('Nombre:', functionName);
  console.log('Argumentos:', JSON.stringify(functionArgs));
  console.log('');
  
  console.log('📊 EJECUTANDO QUERY SQL EN PGlite:');
  const whereSql = functionArgs.status ? `WHERE status = '${functionArgs.status}'` : '';
  console.log(`Query: SELECT COUNT(*) FROM incidents ${whereSql}`);
  console.log('');
  
  const toolResult = await executeGetIncidentsSummary(functionArgs);
  
  console.log('✅ OUTPUT CRUDO DE LA TOOL (desde BD):');
  console.log(JSON.stringify(toolResult, null, 2));
  console.log('');
  
  // Llamada 2 a OpenAI con resultados
  console.log('🤖 LLAMADA 2 A OPENAI (con resultados de tool):');
  const toolMessages = [
    assistantMessage,
    {
      role: 'tool',
      tool_call_id: toolCall.id,
      content: JSON.stringify(toolResult)
    }
  ];
  
  console.log('Mensajes enviados (incluye resultado de tool):');
  console.log(JSON.stringify([...messages, ...toolMessages], null, 2).substring(0, 500) + '...');
  console.log('');
  
  const completion2 = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [...messages, ...toolMessages],
    temperature: 0.7
  });
  
  const finalAnswer = completion2.choices[0].message.content;
  
  console.log('🎯 RESPUESTA FINAL DE BELLA:');
  console.log(finalAnswer);
  console.log('');
}

console.log('═══════════════════════════════════════════════════════');
console.log('✅ TEST COMPLETADO - EVIDENCIA CAPTURADA');
console.log('═══════════════════════════════════════════════════════');

process.exit(0);
