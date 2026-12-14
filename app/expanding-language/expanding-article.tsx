"use client";

import { Fragment, useState } from "react";
import DemoHeader from "../demo-header";

type ExpandableWord = { id: string; term: string; definition: string };
type Part = string | ExpandableWord;
type Sentence = { id: string; parts: Part[]; support?: string };
type Block =
  | { kind: "text"; sentences: Sentence[] }
  | { kind: "support"; id: string; text: string };

const article: Sentence[][] = [
  [
    {
      id: "s1",
      parts: [
        "A sentence is usually treated as a complete and finished thing, a row of words waiting politely to be read from left to right.",
      ],
      support:
        "Cognitive studies of reading show that fluent readers do not decode every letter in sequence. The eye samples the line in short jumps, the mind predicts what comes next, and meaning is assembled from these fragments long before the sentence ends. A finished-looking sentence is, in practice, a small act of continuing negotiation between the page and the reader.",
    },
    {
      id: "s2",
      parts: [
        "But some words carry more than they first appear to, their meanings ",
        { id: "w-compressed", term: "compressed", definition: "packed tightly together; shortened by removing what is unnecessary" },
        " into a single syllable or sign.",
      ],
    },
    {
      id: "s3",
      parts: [
        "A ",
        { id: "w-margin", term: "margin", definition: "the blank edge of a page, traditionally where readers wrote their notes" },
        ", for centuries, was where readers argued back.",
      ],
    },
    {
      id: "s4",
      parts: ["The note did not interrupt the text; it waited beside it."],
    },
  ],
  [
    {
      id: "s5",
      parts: [
        "Language, however, has never been as flat as the printed page makes it look.",
      ],
      support:
        "A printed page flattens what speech keeps alive. In conversation, tone, pause and emphasis carry layers that writing must rebuild with punctuation, rhythm and word choice. What looks flat is often only compressed, waiting for the right pressure to unfold.",
    },
    {
      id: "s6",
      parts: [
        "Every word arrives with a ",
        { id: "w-history", term: "history", definition: "the record of a word\u2019s earlier forms and meanings" },
        " attached to it, older uses trailing behind its present meaning like a wake.",
      ],
    },
    {
      id: "s7",
      parts: [
        { id: "w-attention", term: "Attention", definition: "the mind\u2019s act of focusing on one thing among many" },
        " is the resource that decides which of these layers we notice.",
      ],
    },
    {
      id: "s8",
      parts: [
        "When a sentence opens, the reader\u2019s attention is asked to divide, briefly, without losing the thread.",
      ],
      support:
        "This is why a good aside rarely announces itself. It arrives quietly, is held in mind for a moment, and is released at exactly the point where the sentence can continue without repair. The thread is never dropped; it is simply passed, briefly, from one hand to the other.",
    },
  ],
  [
    {
      id: "s9",
      parts: ["This is not decoration added to language after the fact."],
    },
    {
      id: "s10",
      parts: [
        "It is closer to a ",
        {
          id: "w-palimpsest",
          term: "palimpsest",
          definition: "a page written over more than once, with earlier writing still showing through",
        },
        ", where earlier writing shows through the surface of the new.",
      ],
    },
    {
      id: "s11",
      parts: [
        { id: "w-syntax", term: "Syntax", definition: "the arrangement of words into phrases and clauses" },
        " decides the order in which these layers may appear without breaking the sentence.",
      ],
    },
    {
      id: "s12",
      parts: [
        "A well-made expansion respects that order, arriving as a guest rather than an invasion.",
      ],
      support:
        "The order of words is a contract. Break it too roughly and the reader must stop, backtrack and rebuild the sentence from the wreckage. Expansion that respects syntax costs the reader almost nothing, because the path through the sentence was already clear.",
    },
  ],
  [
    {
      id: "s13",
      parts: [
        "The goal is not more text, but text that knows where to hide.",
      ],
      support:
        "Hidden text changes the moral character of a page. Nothing is demanded; the reader chooses, sentence by sentence, how deep to go. A document that offers layers without requiring them treats reading as a willing act rather than a test of endurance.",
    },
    {
      id: "s14",
      parts: [
        "A page that can open in place teaches a different kind of reading, one where ",
        { id: "w-depth", term: "depth", definition: "meaning that lies below the surface" },
        " is invited rather than demanded.",
      ],
    },
    {
      id: "s15",
      parts: [
        "To collapse it again is simply to close a door the sentence was holding open all along.",
      ],
    },
  ],
];

export default function ExpandingArticle() {
  const [expandedWords, setExpandedWords] = useState<string[]>([]);
  const [expandedSentences, setExpandedSentences] = useState<string[]>([]);

  function toggleWord(id: string) {
    setExpandedWords((all) => (all.includes(id) ? all.filter((item) => item !== id) : [...all, id]));
  }

  function toggleSentence(id: string) {
    setExpandedSentences((all) => (all.includes(id) ? all.filter((item) => item !== id) : [...all, id]));
  }

  function clearAll() {
    setExpandedWords([]);
    setExpandedSentences([]);
  }

  function paragraphBlocks(sentences: Sentence[]): Block[] {
    const blocks: Block[] = [];
    let current: Sentence[] = [];
    for (const sentence of sentences) {
      current.push(sentence);
      if (sentence.support && expandedSentences.includes(sentence.id)) {
        blocks.push({ kind: "text", sentences: current });
        blocks.push({ kind: "support", id: sentence.id, text: sentence.support });
        current = [];
      }
    }
    if (current.length > 0) blocks.push({ kind: "text", sentences: current });
    return blocks;
  }

  function renderSentence(sentence: Sentence) {
    const expanded = expandedSentences.includes(sentence.id);
    return (
      <span key={sentence.id}>
        {sentence.parts.map((part, index) =>
          typeof part === "string" ? (
            <Fragment key={index}>{part}</Fragment>
          ) : (
            <Fragment key={part.id}>
              <button
                type="button"
                className="word-button"
                aria-expanded={expandedWords.includes(part.id)}
                aria-label={`${part.term}: ${expandedWords.includes(part.id) ? "collapse" : "expand"} definition`}
                onClick={() => toggleWord(part.id)}
              >
                {part.term}
              </button>
              {expandedWords.includes(part.id) && (
                <span className="word-definition"> ({part.definition})</span>
              )}
            </Fragment>
          ),
        )}
        {sentence.support && (
          <button
            type="button"
            className="sentence-toggle"
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse supporting paragraph" : "Expand supporting paragraph"}
            onClick={() => toggleSentence(sentence.id)}
          >
            {expanded ? "\u2212" : "+"}
          </button>
        )}
      </span>
    );
  }

  return (
    <>
      <DemoHeader onClear={clearAll} />
      <article className="article">
        {article.map((paragraph, paragraphIndex) =>
          paragraphBlocks(paragraph).map((block, blockIndex) =>
            block.kind === "support" ? (
              <div key={block.id} className="article-p support-reveal">
                <p className="supporting">{block.text}</p>
              </div>
            ) : (
              <p key={`${paragraphIndex}-${blockIndex}`} className="article-p">
                {block.sentences.map((sentence, sentenceIndex) => (
                  <Fragment key={sentence.id}>
                    {sentenceIndex > 0 ? " " : ""}
                    {renderSentence(sentence)}
                  </Fragment>
                ))}
              </p>
            ),
          ),
        )}
      </article>
    </>
  );
}
