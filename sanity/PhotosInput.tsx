"use client";

import { Button, Stack, Text } from "@sanity/ui";
import { useRef, useState } from "react";
import { type ArrayOfObjectsInputProps, insert, setIfMissing, useClient } from "sanity";

/** The list of photos with one more button: pick as many as you like at once, also on a phone. */
export function PhotosInput(props: ArrayOfObjectsInputProps) {
  const client = useClient({ apiVersion: "2026-12-01" });
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; all: number }>();
  const [failed, setFailed] = useState<string[]>([]);
  const { onChange, readOnly } = props;

  async function add(files: File[]) {
    setFailed([]);
    onChange(setIfMissing([]));
    // One after the other, so the photos keep their order and a slow connection can follow.
    for (const [i, file] of files.entries()) {
      setProgress({ done: i, all: files.length });
      try {
        const { _id } = await client.assets.upload("image", file, { filename: file.name });
        onChange(insert([{ _type: "image", _key: crypto.randomUUID().slice(0, 12), asset: { _type: "reference", _ref: _id } }], "after", [-1]));
      } catch {
        setFailed((names) => [...names, file.name]);
      }
    }
    setProgress(undefined);
  }

  return (
    <Stack gap={3}>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void add(files);
        }}
      />
      <Button
        text={progress ? `Adding photo ${progress.done + 1} of ${progress.all}` : "Add photos"}
        tone="primary"
        padding={4}
        disabled={readOnly || Boolean(progress)}
        onClick={() => input.current?.click()}
      />
      {failed.length > 0 && <Text size={1}>Not added: {failed.join(", ")}. Try again with these.</Text>}
      {props.renderDefault(props)}
    </Stack>
  );
}
