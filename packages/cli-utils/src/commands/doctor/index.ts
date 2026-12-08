import { Command } from 'clipanion';
import { exitCode } from '../../utils/error';
import { initTTY } from '../../term';

export class DoctorCommand extends Command {
  static paths = [['doctor']];

  async execute() {
    // NOTE: The runner is loaded lazily, since it imports `typescript`, which tsrs-only
    // installs don't have, and the CLI loads all commands
    const { run } = await import('./runner');
    const result = await initTTY().start(run());
    return exitCode() || (typeof result === 'object' ? result.exit : 0);
  }
}
