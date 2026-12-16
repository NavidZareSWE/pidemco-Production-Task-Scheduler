import { INITIAL_TASKS } from "@/assets/tasks";
import TaskTable from "@/components/module/TaskTable";

const page = () => {
  return (
    <div>
      <TaskTable data={INITIAL_TASKS} />
    </div>
  );
};

export default page;
