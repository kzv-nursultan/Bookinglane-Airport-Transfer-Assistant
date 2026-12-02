import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { hasStandaloneChild, visibleSurfaceChildren } from './surface-framing.ts';
import type { ResolvedNode } from '../../../../vendor/agentplace-a2ui/walker.ts';

const A2UI_DIR = dirname(fileURLToPath(import.meta.url));

function source(relativePath: string): string {
  return readFileSync(join(A2UI_DIR, relativePath), 'utf8');
}

describe('surface layout contract', () => {
  it('leaves SurfaceHeader width to its caller', () => {
    const header = source('blocks/SurfaceHeader.tsx');

    assert.doesNotMatch(header, /mx-auto/, 'header elements must share the caller left rail');
    assert.doesNotMatch(
      header,
      /max-w-/,
      'header children must not establish a narrower nested container',
    );
  });

  it('uses standalone framing only for sole prose and keeps embedded text on the page column edge', () => {
    const textBlock = source('builtin-catalog/TextBlock.tsx');

    assert.match(
      textBlock,
      /TextBlockSurface: FC<A2uiNodeViewProps> = \(\{ node, standalone = true \}\)/,
      'the renderer supplies standalone framing only when the TextBlock owns the surface',
    );
    assert.match(
      textBlock,
      /className=\{\s*standalone\s*\?\s*'mx-auto w-full max-w-prose [^']+'\s*:\s*'w-full max-w-prose'\s*\}/,
      'only standalone prose is centered; embedded prose stays on the shared column edge',
    );
    assert.match(textBlock, /<div className="w-full min-w-0">/);
    assert.match(textBlock, /<div key=\{index\} className="w-full max-w-prose">/);
    assert.doesNotMatch(
      textBlock,
      /max-w-container-/,
      'TextBlock must not inherit the old universal stage-container tiers',
    );
  });

  it('keeps every answer surface in the shared page column', () => {
    const roots = ['TextBlock', 'Table', 'Chart', 'Image', 'Video'];
    for (const name of roots) {
      const renderer = source(`builtin-catalog/${name}.tsx`);
      if (name !== 'TextBlock') {
        assert.doesNotMatch(
          renderer,
          /mx-auto/,
          `${name} must not re-center inside the page column`,
        );
      }
      assert.doesNotMatch(
        renderer,
        /max-w-container-/,
        `${name} must not pick its own page width; the stage page column owns it`,
      );
    }
    assert.match(
      source('builtin-catalog/TextBlock.tsx'),
      /return \(\s*<div className="w-full min-w-0">/,
      'TextBlock section root fills the column and may shrink below its content width',
    );
  });

  it('keeps Form details within one measure when embedded or standalone', () => {
    const form = source('builtin-catalog/Form.tsx');

    assert.match(form, /<div className="w-full min-w-0 max-w-container-form">/);
    assert.doesNotMatch(form, /standalone \?/);
    assert.doesNotMatch(form, /mx-auto/);
  });

  it('sizes form columns against their container rather than the viewport', () => {
    const fields = source('blocks/SmartFormFields.tsx');
    assert.match(fields, /@container\/form-fields/);
    assert.match(fields, /@xl\/form-fields:grid-cols-2/);
    assert.doesNotMatch(fields, /\bmd:|max-w-/);
  });

  it('supplies framing through the existing node renderer', () => {
    const renderer = source('SurfaceRenderer.tsx');
    assert.match(renderer, /standalone = true/);
    assert.match(renderer, /standalone=\{hasStandaloneChild\(node, standalone\)\}/);
    assert.match(renderer, /<Renderer[^>]+standalone=\{standalone\}/);
  });

  it('renders saved TextBlock subtitles as prose only when canonical prose is absent', () => {
    const styles = source('../../styles/markdown-style.css');
    const header = source('blocks/SurfaceHeader.tsx');
    const textBlock = source('builtin-catalog/TextBlock.tsx');

    assert.match(styles, /\.markdown\.prose,\s*\.prose-body\s*\{[^}]*font-size:[^}]*line-height:/);
    assert.match(textBlock, /<SurfaceHeader title=\{title\} \/>/);
    assert.match(
      textBlock,
      /legacySubtitle = 'message' in node\.props \? undefined : optStr\(node\.props\.subtitle\)/,
    );
    assert.match(
      textBlock,
      /<p className="prose-body mb-2 text-foreground">\{legacySubtitle\}<\/p>/,
    );
    assert.match(textBlock, /<MarkdownText text=\{body\}/);
    assert.doesNotMatch(header, /subtitleRole/);
    assert.match(header, /text-base leading-relaxed text-muted-foreground/);
  });

  it('keeps MarkdownText typography independent from container geometry', () => {
    const markdown = source('blocks/MarkdownText.tsx');

    assert.doesNotMatch(markdown, /max-w-container-/);
    assert.doesNotMatch(markdown, /mx-auto/);
  });

  it('shares form-control rounding across field kinds without per-form overrides', () => {
    for (const primitive of [
      'input',
      'textarea',
      'select',
      'date-picker',
      'date-picker-with-selection',
    ]) {
      assert.match(source(`../shadcdn/${primitive}.tsx`), /rounded-input/);
    }
    assert.doesNotMatch(source('blocks/SmartFormFields.tsx'), /rounded-/);
    assert.match(source('blocks/EditableSummary.tsx'), /rounded-input/);
  });

  it('keeps conversation-input rounding independent from canvas controls', () => {
    const styles = source('../../styles/containers.css');
    assert.match(source('../stage/StageOmnibox.tsx'), /className="stage-omnibox group"/);
    assert.match(styles, /\.stage-omnibox\s*\{\s*--radius: 20px;\s*--radius-md: 15px;/);
    assert.match(
      styles,
      /@media[\s\S]*\.stage-omnibox\s*\{\s*--radius: 16px;\s*--radius-md: 12px;/,
    );
  });
});

function node(
  component: string,
  children: ResolvedNode[] = [],
  props: Record<string, unknown> = {},
): ResolvedNode {
  return {
    id: component,
    component,
    known: true,
    props,
    children,
    danglingChildIds: [],
    bindings: {},
  };
}

describe('standalone surface framing', () => {
  it('passes framing through a single-section stack and nested single-child Columns', () => {
    const inner = node('Column', [node('TextBlock')]);
    const outer = node('Column', [inner]);
    assert.strictEqual(hasStandaloneChild(outer, true), true);
    assert.strictEqual(hasStandaloneChild(inner, hasStandaloneChild(outer, true)), true);
  });

  it('does not independently frame children in a mixed composition', () => {
    const inner = node('Column', [node('TextBlock')]);
    const outer = node('Column', [inner, node('Chart')]);
    assert.strictEqual(hasStandaloneChild(outer, true), false);
    assert.strictEqual(hasStandaloneChild(inner, hasStandaloneChild(outer, true)), false);
  });

  it('does not override a row or authored component layout, even with a single child', () => {
    for (const component of ['Row', 'Card', 'BookingCard']) {
      assert.strictEqual(hasStandaloneChild(node(component, [node('TextBlock')]), true), false);
    }
  });

  it('does not mistake unresolved siblings for a standalone child', () => {
    const pending = node('Column', [node('TextBlock')]);
    pending.danglingChildIds = ['chart'];
    assert.strictEqual(hasStandaloneChild(pending, true), false);
    assert.strictEqual(hasStandaloneChild(node('Column'), true), false);
  });

  it('removes only an exact standalone recommendation duplicate', () => {
    const explanation = 'The Sprinter Van fits 7 passengers and 3 suitcases; final fit may vary.';
    const card = node('VehicleRecommendation', [], { explanation });
    const duplicateText = node('Text', [], { text: explanation });
    const duplicateBlock = node('TextBlock', [], { body: explanation });
    const column = node('Column', [duplicateText, card, duplicateBlock]);

    assert.deepEqual(visibleSurfaceChildren(column), [card]);
  });

  it('preserves a flight-number question beside the recommendation', () => {
    const card = node('VehicleRecommendation', [], { explanation: 'Fits 7 passengers and 3 suitcases.' });
    const question = node('TextBlock', [], { body: 'Do you have a flight number for pickup at SFO?' });

    assert.deepEqual(visibleSurfaceChildren(node('Column', [card, question])), [card, question]);
  });

  it('preserves important special-requirements instructions beside the recommendation', () => {
    const card = node('VehicleRecommendation', [], { explanation: 'Fits 7 passengers and 3 suitcases.' });
    const instructions = node('TextBlock', [], {
      body: 'Tell us about child seats, mobility needs, or oversized luggage so the vehicle fit can be reviewed.'
    });

    assert.deepEqual(visibleSurfaceChildren(node('Column', [card, instructions])), [card, instructions]);
  });

  it('preserves a relevant business link beside the recommendation', () => {
    const card = node('VehicleRecommendation', [], { explanation: 'Fits 7 passengers and 3 suitcases.' });
    const link = node('TextBlock', [], {
      body: 'For current options, visit [Bookinglane](https://www.bookinglane.com/).'
    });

    assert.deepEqual(visibleSurfaceChildren(node('Column', [card, link])), [card, link]);
  });

  it('preserves a booking or availability disclaimer beside the recommendation', () => {
    const card = node('VehicleRecommendation', [], { explanation: 'Fits 7 passengers and 3 suitcases.' });
    const disclaimer = node('TextBlock', [], {
      body: 'This is a provisional fit only; availability and actual luggage fit are not verified.'
    });

    assert.deepEqual(visibleSurfaceChildren(node('Column', [card, disclaimer])), [card, disclaimer]);
  });

  it('preserves structured TextBlock content even when its body repeats the card explanation', () => {
    const explanation = 'Fits 7 passengers and 3 suitcases.';
    const card = node('VehicleRecommendation', [], { explanation });
    const structured = node('TextBlock', [], {
      body: explanation,
      blocks: [{ type: 'button', label: 'Review inquiry', intent: 'review' }],
    });

    assert.deepEqual(visibleSurfaceChildren(node('Column', [card, structured])), [card, structured]);
  });

  it('uses the updated recommendation text when counts change from SUV to Sprinter', () => {
    const previous = node('VehicleRecommendation', [], {
      vehicleId: 'premium-suv',
      explanation: 'The Premium SUV fits 4 passengers and 3 suitcases.',
    });
    const previousText = node('Text', [], { text: 'The Premium SUV fits 4 passengers and 3 suitcases.' });
    const next = node('VehicleRecommendation', [], {
      vehicleId: 'sprinter-van',
      explanation: 'The Sprinter Van fits 7 passengers and 3 suitcases.',
    });
    const nextText = node('Text', [], { text: 'The Sprinter Van fits 7 passengers and 3 suitcases.' });

    assert.deepEqual(visibleSurfaceChildren(node('Column', [previous, previousText])), [previous]);
    assert.deepEqual(visibleSurfaceChildren(node('Column', [next, nextText])), [next]);
  });

  it('keeps a recommendation card with no additional text unchanged', () => {
    const card = node('VehicleRecommendation', [], { explanation: 'Fits 7 passengers and 3 suitcases.' });

    assert.deepEqual(visibleSurfaceChildren(node('Column', [card])), [card]);
  });

  it('keeps all children unchanged when no vehicle recommendation is present', () => {
    const prose = node('TextBlock', [], { body: 'A useful response.' });
    const column = node('Column', [prose, node('InquirySummary')]);

    assert.deepEqual(visibleSurfaceChildren(column), column.children);
  });

  it('does not change framing for short, long or translated text', () => {
    for (const body of ['Thanks!', 'A longer answer. '.repeat(100), 'Спасибо!']) {
      const text = node('TextBlock');
      text.props.body = body;
      assert.strictEqual(hasStandaloneChild(node('Column', [text]), true), true);
    }
  });
});
