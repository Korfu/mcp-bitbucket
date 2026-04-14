import { AxiosInstance } from 'axios';
import { Config, PullRequestComment } from '../../types';

export const getPullRequestCommentTool = {
  name: 'get_pull_request_comment',
  description: 'Get a single comment on a pull request by its ID.',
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
      comment_id: {
        type: 'string',
        description: 'The ID of the comment.',
      },
    },
    required: ['repository_name', 'pull_request_id', 'comment_id'],
  },
};

export async function getPullRequestComment(
  axiosInstance: AxiosInstance,
  config: Config,
  args: any
): Promise<{ content: Array<{ type: string; text: string }> }> {
  try {
    const { repository_name, pull_request_id, comment_id } = args;

    if (!repository_name) {
      throw new Error('Repository name is required');
    }
    if (!pull_request_id) {
      throw new Error('Pull request ID is required');
    }
    if (!comment_id) {
      throw new Error('Comment ID is required');
    }

    console.error(
      `Fetching comment ${comment_id} on PR #${pull_request_id} in repository: ${repository_name}`
    );

    const response = await axiosInstance.get<PullRequestComment>(
      `/repositories/${config.BITBUCKET_WORKSPACE}/${repository_name}/pullrequests/${pull_request_id}/comments/${comment_id}`
    );

    const comment = response.data;

    const lines = [
      `**Comment #${comment.id} by ${comment.user.display_name}**`,
      `- Created: ${comment.created_on}`,
      `- Updated: ${comment.updated_on}`,
    ];

    if (comment.deleted) {
      lines.push('- Content: [deleted]');
    } else {
      lines.push(`- Content: ${comment.content.raw}`);
    }

    if (comment.inline) {
      lines.push(
        `- File: ${comment.inline.path}${comment.inline.to ? `, line ${comment.inline.to}` : ''}${comment.inline.outdated ? ' (outdated)' : ''}`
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
    console.error('Error fetching pull request comment:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error fetching pull request comment: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`,
        },
      ],
    };
  }
}
