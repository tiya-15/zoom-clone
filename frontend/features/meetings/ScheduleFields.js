export default function ScheduleFields() {
  return (
    <>
      <label>
        Topic
        <input
          name="title"
          required
          maxLength={200}
          placeholder="Meeting title"
        />
      </label>
      <label>
        Description
        <textarea name="description" maxLength={3000} />
      </label>
      <label>
        Start (local time)
        <input required name="scheduled_at" type="datetime-local" />
      </label>
      <label>
        Duration in minutes
        <input
          required
          name="duration_minutes"
          type="number"
          min="1"
          max="1440"
          defaultValue="30"
        />
      </label>
    </>
  );
}
