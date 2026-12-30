import {
    Context,
    DocumentModel,
    Handler,
    ObjectId,
    PERM,
    PermissionError,
    PRIV,
    ProblemModel,
    ProblemNotFoundError,
    SolutionModel,
    SolutionNotFoundError,
    Types,
    UserModel,
    param,
} from 'hydrooj';

const DOC_TYPE = DocumentModel.TYPE_PROBLEM_SOLUTION;

function canViewVoteList(user: Handler['user'], psdoc: { owner: number }): boolean {
    if (user.own(psdoc)) return true;
    if (user.hasPerm(PERM.PERM_EDIT_PROBLEM_SOLUTION)) return true;
    if (user.hasPriv(PRIV.PRIV_EDIT_SYSTEM)) return true;
    return false;
}

async function collectVoters(domainId: string, psid: ObjectId) {
    const rows = await DocumentModel.getMultiStatus(domainId, DOC_TYPE, {
        docId: psid,
        vote: { $in: [1, -1] },
    }).project<{ uid: number; vote: number }>({ uid: 1, vote: 1 }).toArray();

    const upuids: number[] = [];
    const downuids: number[] = [];
    for (const row of rows) {
        if (row.vote === 1) upuids.push(row.uid);
        else if (row.vote === -1) downuids.push(row.uid);
    }
    return { upuids, downuids };
}

class ProblemSolutionVotesHandler extends Handler {
    pdoc: Awaited<ReturnType<typeof ProblemModel.get>>;

    @param('pid', Types.ProblemId)
    @param('psid', Types.ObjectId)
    async _prepare(domainId: string, pid: number | string, psid: ObjectId) {
        this.pdoc = await ProblemModel.get(domainId, pid);
        if (!this.pdoc) throw new ProblemNotFoundError(domainId, pid);
        if (!ProblemModel.canViewBy(this.pdoc, this.user)) {
            throw new PermissionError(PERM.PERM_VIEW_PROBLEM_HIDDEN);
        }
    }

    @param('psid', Types.ObjectId)
    async get(domainId: string, psid: ObjectId) {
        this.checkPerm(PERM.PERM_VIEW_PROBLEM_SOLUTION);
        const psdoc = await SolutionModel.get(domainId, psid);
        if (psdoc.parentId !== this.pdoc.docId) {
            throw new SolutionNotFoundError(domainId, psid);
        }
        if (!canViewVoteList(this.user, psdoc)) {
            throw new PermissionError(PERM.PERM_EDIT_PROBLEM_SOLUTION);
        }

        const { upuids, downuids } = await collectVoters(domainId, psid);
        const udict = await UserModel.getList(domainId, [
            ...upuids, ...downuids, psdoc.owner, this.pdoc.owner,
        ]);
        const author = udict[psdoc.owner];

        this.response.template = 'solution_votes.html';
        this.response.body = {
            pdoc: this.pdoc,
            psdoc,
            upuids,
            downuids,
            udict,
            author,
            voteTotal: psdoc.vote ?? 0,
        };
    }
}

export async function apply(ctx: Context) {
    ctx.Route(
        'problem_solution_votes',
        '/p/:pid/solution/:psid/votes',
        ProblemSolutionVotesHandler,
        PERM.PERM_VIEW_PROBLEM,
    );
    ctx.on('handler/after/ProblemSolution#get', async (handler: Handler) => {
        const body = handler.response.body as {
            psdocs?: Array<{ docId: ObjectId; owner: number }>;
            pdoc?: { pid?: number; docId: number };
            solution_vote_list_urls?: Record<string, string>;
        } | undefined;
        if (!body?.psdocs?.length || !body.pdoc) return;

        const urls: Record<string, string> = {};
        const pid = body.pdoc.pid ?? body.pdoc.docId;
        for (const psdoc of body.psdocs) {
            if (!canViewVoteList(handler.user, psdoc)) continue;
            const psidKey = String((psdoc as { docId?: ObjectId; _id?: ObjectId }).docId
                ?? (psdoc as { _id?: ObjectId })._id);
            urls[psidKey] = handler.url('problem_solution_votes', {
                pid,
                psid: (psdoc as { docId: ObjectId }).docId ?? (psdoc as { _id: ObjectId })._id,
            });
        }
        body.solution_vote_list_urls = urls;
        handler.UiContext.solution_vote_list_urls = urls;
    });

    ctx.i18n.load('zh', {
        '题解投票明细': '题解投票明细',
        '好评 ({0})': '好评 ({0})',
        '差评 ({0})': '差评 ({0})',
        '查看赞/踩名单': '查看赞/踩名单',
        '暂无好评': '暂无好评',
        '暂无差评': '暂无差评',
        '题解作者': '题解作者',
        '当前得分': '当前得分',
        '返回题解': '返回题解',
    });
    ctx.i18n.load('en', {
        '题解投票明细': 'Solution votes',
        '好评 ({0})': 'Upvotes ({0})',
        '差评 ({0})': 'Downvotes ({0})',
        '查看赞/踩名单': 'View voters',
        '暂无好评': 'No upvotes yet',
        '暂无差评': 'No downvotes yet',
        '题解作者': 'Author',
        '当前得分': 'Score',
        '返回题解': 'Back to solutions',
    });
}

export const name = 'solution-votes';