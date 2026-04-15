import { AxiosInstance } from 'axios';
import { Config, PullRequestComment } from '../../types.js';

export const addPullRequestCommentTool = {
  name: 'add_pull_request_comment',
  description:
    'Add a comment to a pull request. Supports general comments, inline comments on specific files/lines, and replies to existing comments.',
  inputSchema: {
    type: 'object',
    properties: {
      repository_name: {
        type: 'string',
        description: 'Name of the repository (repo slug)',
      },
      pull_request_id: {
        type: 'string',
        description: 'The ID of the pull request.',
      },
      content: {
        type: 'string',
        description:
          'The comment text content (supports Bitbucket markdown formatting).',
      },
      inline_path: {
        type: 'string',
        description:
          'File path for an inline comment (e.g. "src/index.ts"). Required for inline comments.',
      },
      inline_to: {
        type: 'number',
        description:
          'The line number in the new version of the file for an inline comment.',
      },
      inline_from: {
        type: 'number',
        description:
          'The line number in the old version of the file for an inline comment (for commenting on removed lines).',
      },
      parent_id: {
        type: 'number',
        description:
          'The ID of a parent comment to reply to. Creates a threaded reply.',
      },
    },
    required: ['repository_name', 'pull_request_id', 'content'],
  },
};

export async function addPullRequestComment(
  axiosInstance: AxiosInstance,
  config: Config,
  args: any
): Promise<{ content: Array<{ type: string; text: string }> }> {
  try {
    const {
      repository_name,
      pull_request_id,
      content,
      inline_path,
      inline_to,
      inline_from,
      parent_id,
    } = args;

    if (!repository_name) {
      throw new Error('Repository name is required');
    }
    if (!pull_request_id) {
      throw new Error('Pull request ID is required');
    }
    if (!content) {
      throw new Error('Comment content is required');
    }

    console.error(
      `Adding comment to PR #${pull_request_id} in repository: ${repository_name}`
    );

    const body: Record<string, any> = {
      content: { raw: content },
    };

    if (inline_path) {
      body.inline = {
        path: inline_path,
        ...(inline_to !== undefined && { to: inline_to }),
        ...(inline_from !== undefined && { from: inline_from }),
      };
    }

    if (parent_id !== undefined) {
      body.parent = { id: parent_id };
    }

    const response = await axiosInstance.post<PullRequestComment>(
      `/repositories/${config.BITBUCKET_WORKSPACE}/${repository_name}/pullrequests/${pull_request_id}/comments`,
      body
    );

    const comment = response.data;

    const lines = [
      `**Comment #${comment.id} added successfully**`,
      `- Author: ${comment.user.display_name}`,
      `- Created: ${comment.created_on}`,
      `- Content: ${comment.content.raw}`,
    ];

    if (comment.inline) {
      lines.push(
        `- File: ${comment.inline.path}${comment.inline.to ? `, line ${comment.inline.to}` : ''}${comment.inline.from ? ` (old line ${comment.inline.from})` : ''}`
      );
    }

    if (comment.parent) {
      lines.push(`- Reply to comment #${comment.parent.id}`);
    }

    lines.push(`- URL: ${comment.links.html.href}`);

    return {
      content: [
        {
          type: 'text',
          text: lines.join('\n'),
        },
      ],
    };
  } catch (error) {
    console.error('Error adding pull request comment:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error adding pull request comment: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`,
        },
      ],
    };
  }
}
