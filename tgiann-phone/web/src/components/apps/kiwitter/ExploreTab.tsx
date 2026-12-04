import ExploreList from "@/components/social/ExploreList";

/** Search tab before anything is typed: trends (tap → hashtag screen) and who to follow. */
export default function ExploreTab({
  paddingStart,
  paddingEnd,
}: {
  paddingStart: number;
  paddingEnd: number;
}) {
  return (
    <ExploreList
      paddingStart={paddingStart}
      paddingEnd={paddingEnd}
      className="absolute inset-0"
    />
  );
}
