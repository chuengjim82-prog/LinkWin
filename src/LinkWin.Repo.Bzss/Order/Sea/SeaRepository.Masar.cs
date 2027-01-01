namespace LinkWin.Repo.Bzss.Order;

public sealed partial class SeaRepository
{
    const string Eligible = $"""
        from dbo.tb_Order_BaseInfo b
        join dbo.tb_Order_Waybill w on w.OrderId=b.Id and w.IsDeleted=0 and w.MasarSeenAt is null
        join dbo.tb_Base_Serv6Status p on p.Id=b.Status1Id and p.StatusLevel=1 and p.Statusi=3 and p.IsDeleted=0 and p.IsActived=1
        join dbo.tb_Base_Serv6Status s on s.Id=b.Status2Id and s.StatusLevel=2 and s.Statusi=30 and s.ParentId=p.Id
            and s.ObjectType=1 and s.IsDeleted=0 and s.IsActived=1
        where isnull(b.IsDeleted,0)=0 and b.Status1i=3 and b.Status2i=30 and b.ServKindId in ({Kind})
          and (@manual=1 or exists(select 1 from dbo.tb_Order_MasarOwner where EnvCode=@env))
        """;
    const string Due = """
         and (w.MasarLeaseUntil is null or w.MasarLeaseUntil<=sysutcdatetime())
         and (w.MasarCheckMsg<>'Limited' or w.MasarCheckMsg is null or w.MasarNextAt<=sysutcdatetime())
         and (@manual=1 or (w.MasarPaused=0 and (w.MasarNextAt is null or w.MasarNextAt<=sysutcdatetime()))
            or isnull(w.WaybillNo,'') collate Latin1_General_100_BIN2 <> isnull(w.MasarCheckedNo,''))
        """;

    public Task<List<Row>> DueMasar(string env, int size) =>
        Query("select top (@size) b.Id " + Eligible + Due + " order by w.MasarNextAt,b.Id", new { env, size, manual = false });

    public async Task<Row?> ClaimMasar(int id, string env, Guid lease, bool manual) =>
        (await Query("""
            update w set MasarLease=@lease,MasarLeaseUntil=dateadd(second,90,sysutcdatetime())
            output inserted.Id WaybillId,inserted.OrderId,inserted.WaybillNo,inserted.MasarCheckedNo,
                inserted.MasarLease,inserted.MasarCandidateAt,inserted.MasarRequestId,inserted.MasarFailCount,b.RowVer
            """ + " " + Eligible + Due + " and b.Id=@id", new { env, lease, manual, id })).SingleOrDefault();

    public async Task<bool> OwnsMasar(Row ticket, string env, bool manual) =>
        (await Query("select w.Id " + Eligible.Replace("Waybill w", "Waybill w with(updlock,holdlock)") + """
             and w.Id=@bill and w.OrderId=@id and w.MasarLease=@lease and w.MasarLeaseUntil>sysutcdatetime()
             and isnull(w.WaybillNo,'') collate Latin1_General_100_BIN2=@number
            """, new
        {
            env,
            manual,
            id = ticket.Number("OrderId"),
            bill = ticket.Number("WaybillId"),
            lease = ticket["MasarLease"],
            number = ticket.Text("WaybillNo")
        })).Count == 1;

    public async Task FinishMasar(Row ticket, Row log, int? delay, bool stale)
    {
        if (stale)
            await Query("update dbo.tb_Order_Waybill set MasarLease=null,MasarLeaseUntil=null where Id=@WaybillId and MasarLease=@MasarLease", ticket);
        else
            await One("""
                update dbo.tb_Order_Waybill set MasarLease=null,MasarLeaseUntil=null,MasarCheckedNo=WaybillNo,
                    MasarCheckAt=case when @cached=1 then MasarCheckAt else sysutcdatetime() end,
                    MasarCheckCount=MasarCheckCount+1-@cached,MasarFailCount=@fail,MasarCheckMsg=@msg,
                    MasarCandidateAt=@seen,MasarRequestId=@request,MasarPaused=@pause,
                    MasarNextAt=dateadd(second,convert(int,@seconds),sysutcdatetime())
                output inserted.Id where Id=@bill and MasarLease=@lease and MasarLeaseUntil>sysutcdatetime()
                """, new
            {
                cached = log.Text("ResultCode") == "Cached" ? 1 : 0,
                fail = ticket.Number("MasarFailCount"),
                msg = log.Text("ApplyResult"),
                seen = log["MasarSeenAt"],
                request = log["RequestId"],
                pause = delay == null,
                seconds = delay,
                bill = ticket.Number("WaybillId"),
                lease = ticket["MasarLease"]
            });
        var names = string.Join(",", log.Keys);
        await Query($"insert dbo.tb_Order_MasarOutbox({names}) values (@{names.Replace(",", ",@")})", log);
    }

    public async Task NoticeMasar(int order, int bill, string code, DateTime? seen) =>
        await Query("""
            insert dbo.tb_Order_MasarNotice(OrderId,WaybillId,WaybillNo,UserId,ResultCode,SeenAt)
            select b.Id,w.Id,w.WaybillNo,coalesce(nullif(b.OperatorId,0),b.CreatorId,0),@code,@seen
            from dbo.tb_Order_BaseInfo b join dbo.tb_Order_Waybill w on w.OrderId=b.Id
            where b.Id=@order and w.Id=@bill and not exists(
                select 1 from dbo.tb_Order_MasarNotice with(updlock,holdlock) where OrderId=@order and WaybillId=@bill
                and isnull(WaybillNo,'')=isnull(w.WaybillNo,'') and ResultCode=@code and (SeenAt=@seen or SeenAt is null and @seen is null))
            """, new { order, bill, code, seen });

    public Task<List<Row>> MasarInbox(int? read) => Query("""
        if @read is not null update dbo.tb_Order_MasarNotice set ReadAt=sysutcdatetime() where Id=@read and UserId=@uid;
        select top (20) n.Id,n.OrderId,b.OrderNo,n.WaybillNo,n.ResultCode,n.SeenAt,dateadd(hour,24,n.SeenAt) DeadlineAt
        from dbo.tb_Order_MasarNotice n join dbo.tb_Order_BaseInfo b on b.Id=n.OrderId and isnull(b.IsDeleted,0)=0
        join dbo.tb_Order_Waybill w on w.Id=n.WaybillId and w.OrderId=b.Id and w.IsDeleted=0
        where n.UserId=@uid and @uid>0 and coalesce(nullif(b.OperatorId,0),b.CreatorId)=@uid and n.ReadAt is null
          and isnull(w.WaybillNo,'')=isnull(n.WaybillNo,'') and (n.ResultCode='Registered' or b.Status1i=3 and b.Status2i=30)
        order by n.Id desc
        """, new { read, uid = user.UserId });

    public void MasarSavepoint(bool rollback)
    {
        if (rollback) transaction!.Rollback("Masar");
        else transaction!.Save("Masar");
    }
}
