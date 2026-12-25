import { formatDate } from "../format.js";

const DESCRIPTIONS = {
  created: () => "reported this incident",
  assignment: (entry) => `assigned this to ${entry.to}`,
  status: (entry) => `changed status from ${entry.from} to ${entry.to}`,
  comment: () => "commented",
};

export const Timeline = ({ entries }) => (
  <ol className="timeline">
    {entries.map((entry) => (
      <li key={entry._id} className={`entry-${entry.type}`}>
        <p><strong>{entry.user?.name ?? "Unknown user"}</strong> {DESCRIPTIONS[entry.type](entry)}</p>
        {entry.message && <p className="entry-message">{entry.message}</p>}
        <time dateTime={entry.at}>{formatDate(entry.at)}</time>
      </li>
    ))}
  </ol>
);
