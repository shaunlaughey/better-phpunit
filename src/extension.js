const vscode = require('vscode');
const PhpUnitCommand = require('./phpunit-command.js');
const RemotePhpUnitCommand = require('./remote-phpunit-command.js');
const DockerPhpUnitCommand = require('./docker-phpunit-command.js');

var globalCommand;

module.exports.activate = function (context) {
    let disposables = [];

    disposables.push(vscode.commands.registerCommand('better-phpunit.run', async () => {
        let command;
        const workspaceFolder = getWorkspaceFolderFromActiveEditor();

        // Use the workspace folder URI as the resource parameter for proper scoping.
        const config = vscode.workspace.getConfiguration("better-phpunit", workspaceFolder?.uri);

        if (config.get("docker.enable")) {
            command = new DockerPhpUnitCommand({ workspaceFolder });
        } else if (config.get("ssh.enable")) {
            command = new RemotePhpUnitCommand({ workspaceFolder });
        } else {
            command = new PhpUnitCommand({ workspaceFolder });
        }

        await runCommand(command);
    }));

    disposables.push(vscode.commands.registerCommand('better-phpunit.run-file', async () => {
        let command;
        const workspaceFolder = getWorkspaceFolderFromActiveEditor();

        if (vscode.workspace.getConfiguration("better-phpunit", workspaceFolder?.uri).get("docker.enable")) {
            command = new DockerPhpUnitCommand({ runFile: true, workspaceFolder });
        } else if (vscode.workspace.getConfiguration("better-phpunit", workspaceFolder?.uri).get("ssh.enable")) {
            command = new RemotePhpUnitCommand({ runFile: true, workspaceFolder });
        } else {
            command = new PhpUnitCommand({ runFile: true, workspaceFolder });
        }

        await runCommand(command);
    }));

    disposables.push(vscode.commands.registerCommand('better-phpunit.run-suite', async () => {
        let command;
        const workspaceFolder = getWorkspaceFolderFromActiveEditor();

        if (vscode.workspace.getConfiguration("better-phpunit", workspaceFolder?.uri).get("docker.enable")) {
            command = new DockerPhpUnitCommand({ runFullSuite: true, workspaceFolder });
        } else if (vscode.workspace.getConfiguration("better-phpunit", workspaceFolder?.uri).get("ssh.enable")) {
            command = new RemotePhpUnitCommand({ runFullSuite: true, workspaceFolder });
        } else {
            command = new PhpUnitCommand({ runFullSuite: true, workspaceFolder });
        }

        await runCommand(command);
    }));

    disposables.push(vscode.commands.registerCommand('better-phpunit.run-previous', async () => {
        await runPreviousCommand();
    }));

    disposables.push(vscode.tasks.registerTaskProvider('phpunit', {
        provideTasks: () => {
            return [new vscode.Task(
                { type: "phpunit", task: "run" },
                2,
                "run",
                'phpunit',
                new vscode.ShellExecution(globalCommand.output),
                '$phpunit'
            )];
        }
    }));

    context.subscriptions.push(disposables);
}

async function runCommand(command) {
    setGlobalCommandInstance(command);

    vscode.window.activeTextEditor
        || vscode.window.showErrorMessage('Better PHPUnit: open a file to run this command');

    await vscode.commands.executeCommand('workbench.action.terminal.clear');
    await vscode.commands.executeCommand('workbench.action.tasks.runTask', 'phpunit: run');
}

async function runPreviousCommand() {
    await vscode.commands.executeCommand('workbench.action.terminal.clear');
    await vscode.commands.executeCommand('workbench.action.tasks.runTask', 'phpunit: run');
}

function setGlobalCommandInstance(commandInstance) {
    // Store this object globally for the provideTasks, "run-previous", and for tests to assert against.
    globalCommand = commandInstance;
}

function getWorkspaceFolderFromActiveEditor() {
    const activeEditor = vscode.window.activeTextEditor;
    if (activeEditor) {
        const folder = vscode.workspace.getWorkspaceFolder(activeEditor.document.uri);
        return folder;
    }
    return undefined;
}

// This method is exposed for testing purposes.
module.exports.getGlobalCommandInstance = function () {
    return globalCommand;
}
