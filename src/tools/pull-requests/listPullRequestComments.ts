import { AxiosInstance } from 'axios';
import {
  Config,
  BitbucketPaginatedResponse,
  PullRequestComment,
} from '../../types';

export const listPullRequestCommentsTool = {
  name: 'list_pull_request_comments',
  description:
    'List all comments on a pull request. Returns global, inline comments and replies, sorted from oldest to newest by default.',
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
      pagelen: {
        type: 'number',
        description:
          'Number of comments per page (default 20, max 100).',
      },
      page: {
        type: 'number',
        description: 'Page number to retrieve (default 1).',
      },
    },
    required: ['repository_name', 'pull_request_id'],
  },
};

export async function listPullRequestComments(
  axiosInstance: AxiosInstance,
  config: Config,
  args: any
): Promise<{ content: Array<{ type: string; text: string }> }> {
  try {
    const { repository_name, pull_request_id, pagelen, page } = args;

    if (!repository_name) {
      throw new Error('Repository name is required');
    }
    if (!pull_request_id) {
      throw new Error('Pull request ID is required');
    }

    console.error(
      `Fetching comments for PR #${pull_request_id} in repository: ${repository_name}`
    );

    const response = await axiosInstance.get<
      BitbucketPaginatedResponse<PullRequestComment>
    >(
      `/repositories/${config.BITBUCKET_WORKSPACE}/${repository_name}/pullrequests/${pull_request_id}/comments`,
      {
        params: {
          ...(pagelen && { pagelen }),
          ...(page && { page }),
        },
      }
    );

    const comments = response.data.values;
    const summary = `Found ${comments.length} comments on PR #${pull_request_id} in repository "${repository_name}"`;

    const commentList = comments
      .map(comment => {
        const lines = [
          `**Comment #${comment.id} by ${comment.user.display_name}** (${comment.created_on})`,
        ];

        if (comment.deleted) {
          lines.push('- [deleted]');
        } else {
          lines.push(`- ${comment.content.raw}`);
        }

        if (comment.inline) {
          lines.push(
            `- File: ${comment.inline.path}${comment.inline.to ? `, line ${comment.inline.to}` : ''}${comment.inline.outdated ? ' (outdated)' : ''}`
          );
        }

        if (comment.parent) {
          lines.push(`- Reply to comment #${comment.parent.id}`);
        }

        return lines.join('\n');
      })
      .join('\n\n');

    const pagination = response.data.next
      ? `\n\n_More comments available. Use page parameter to fetch next page._`
      : '';

    return {
      content: [
        {
          type: 'text',
          text: `${summary}\n\n${commentList}${pagination}`,
        },
      ],
    };
  } catch (error) {
    console.error('Error fetching pull request comments:', error);
    return {
      content: [
        {
          type: 'text',
          text: `Error fetching pull request comments: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`,
        },
      ],
    };
  }
}
