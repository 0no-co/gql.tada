import { Command } from 'clipanion';
import { exitCode } from '../../utils/error';
import { initTTY } from '../../term';

export class DoctorCommand extends Command {
  static paths = [['doctor']];

  async execute() {
    // NOTE: The runner is loaded lazily, since it imports `typescript`, which tsrs-only
    // installs don't have, and the CLI loads all commands
    let run: typeof import('./runner').run;
    try {
      ({ run } = await import('./runner'));
    } catch (error: any) {
      if (error && /typescript/.test(String(error.message))) {
        this.context.stderr.write(
          '`gql.tada doctor` requires `typescript` to be installed, and does not support tsrs yet.\n'
        );
        return 1;
      }
      throw error;
    }
    const result = await initTTY().start(run());
    return exitCode() || (typeof result === 'object' ? result.exit : 0);
  }
}
