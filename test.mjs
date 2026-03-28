import Anthropic from '@anthropic-ai/sdk';
import 'dotenv/config';

const c = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

c.messages.create({
  model: 'claude-haiku-4-5',
  max_tokens: 10,
  messages: [{ role: 'user', content: 'hi' }]
})
.then(r => console.log(' KEY WORKS:', r.id))
.catch(e => console.log(' ERROR:', e.message));