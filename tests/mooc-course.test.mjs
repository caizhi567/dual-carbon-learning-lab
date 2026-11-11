import assert from "node:assert/strict";
import test from "node:test";
import { courseChapters, courseUrl } from "../lib/mooc-course.ts";

test("course supplement covers every public outline topic in chapters 2-7", () => {
  assert.deepEqual(courseChapters.map((chapter) => chapter.number), [2, 3, 4, 5, 6, 7]);
  assert.deepEqual(courseChapters.map((chapter) => chapter.topics.length), [7, 7, 9, 3, 6, 3]);
  assert.match(courseUrl, /icourse163\.org\/course\/NWU-1485329164/);
  for (const chapter of courseChapters) {
    assert.match(chapter.source.url, /^https:\/\//);
    assert.ok(chapter.outcome && chapter.caution);
    for (const topic of chapter.topics) {
      assert.match(topic.id, new RegExp(`^${chapter.number}\\.\\d+$`));
      assert.ok(topic.title && topic.point && topic.task);
    }
  }
});
