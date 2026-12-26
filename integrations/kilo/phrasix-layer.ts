import type { Plugin } from '@kilocode/plugin';
import { applyLayer } from 'phrasix/layer';

const PhrasixLayer: Plugin = async ({ directory }) => ({
  'chat.message': async (_input, output) => {
    const part = output.parts.find((item) => item.type === 'text' && !item.synthetic);
    if (!part || part.type !== 'text') return;
    const result = await applyLayer(part.text, directory);
    if (result.action === 'compiled') {
      part.text = result.text;
    }
  },
});

export default { id: 'phrasix-layer', server: PhrasixLayer };
