import { Plugin } from '@opencode/plugin';
import { applyLayer } from 'phrasix/layer';

export default Plugin.define({
  id: 'phrasix-layer',
  async setup(ctx) {
    await ctx.session.hook('prompt', async (event) => {
      const result = await applyLayer(event.prompt.text, ctx.location.directory);
      if (result.action === 'compiled') {
        event.prompt.text = result.text;
      }
    });
  },
});
