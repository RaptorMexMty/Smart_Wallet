'use client';

import { useMemo, useState } from 'react';
import type { Group, Settlement } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatCurrency } from '@/lib/utils';
import { useUser } from '@/firebase/auth/use-user';
import { SettleDebtDialog } from './settle-debt-dialog';
import { PrivacyWrapper } from '../privacy-wrapper';

interface GroupBalancesProps {
    group: Group;
}

export function GroupBalances({ group }: GroupBalancesProps) {
    const { user, userProfile } = useUser();
    const [settlementInfo, setSettlementInfo] = useState<{ toUser: any, amount: number } | null>(null);

    const { debts, credits } = useMemo(() => {
        if (!user?.uid || !group.balances || !group.members) return { debts: [], credits: [] };

        const currentUserId = user.uid;
        const balances = group.balances;
        const members = group.members;

        let tempDebts: { to: any, amount: number }[] = [];
        let tempCredits: { from: any, amount: number }[] = [];

        // Simple Debt Logic: who owes what to whom
        for (const fromId in balances) {
            if (balances[fromId] < 0) { // fromId owes money
                for (const toId in balances) {
                    if (balances[toId] > 0) { // toId is owed money
                        const amount = Math.min(Math.abs(balances[fromId]), balances[toId]);
                        if (amount > 0.01) {
                            if (fromId === currentUserId) {
                                tempDebts.push({
                                    to: members.find(m => m.userId === toId),
                                    amount: amount,
                                });
                            } else if (toId === currentUserId) {
                                tempCredits.push({
                                    from: members.find(m => m.userId === fromId),
                                    amount: amount,
                                });
                            }
                        }
                    }
                }
            }
        }
        
        // This is a simplified display. A full debt simplification (e.g., A owes B, B owes C -> A owes C) is more complex.
        // For now, we'll just show direct relationships.
        return { debts: tempDebts, credits: tempCredits };

    }, [group.balances, group.members, user]);
    
    if (!user || !userProfile) return null;

    const handleSettleUp = (toUser: any, amount: number) => {
        setSettlementInfo({ toUser, amount });
    }

    const youOweList = debts.map(d => (
        <div key={d.to.userId} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
            <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                    <AvatarImage src={d.to.avatar} />
                    <AvatarFallback>{d.to.name?.charAt(0) || '?'}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-sm font-medium">Le debes a {d.to.name}</p>
                    <p className="text-sm text-red-600 font-bold"><PrivacyWrapper>{formatCurrency(d.amount)}</PrivacyWrapper></p>
                </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => handleSettleUp(d.to, d.amount)}>Saldar</Button>
        </div>
    ));

    const oweYouList = credits.map(c => (
        <div key={c.from.userId} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
            <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                    <AvatarImage src={c.from.avatar} />
                    <AvatarFallback>{c.from.name?.charAt(0) || '?'}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-sm font-medium">{c.from.name} te debe</p>
                    <p className="text-sm text-green-600 font-bold"><PrivacyWrapper>{formatCurrency(c.amount)}</PrivacyWrapper></p>
                </div>
            </div>
            <Button size="sm" variant="ghost" disabled>Recordar</Button>
        </div>
    ));

    return (
        <>
            <Card>
                <CardContent className="p-4 grid gap-4">
                    <div>
                        <h3 className="text-md font-semibold mb-2 text-destructive">Debes</h3>
                        <div className="space-y-2">
                            {youOweList.length > 0 ? youOweList : <p className="text-xs text-muted-foreground p-2">No debes nada en este grupo.</p>}
                        </div>
                    </div>
                    <div>
                        <h3 className="text-md font-semibold mb-2 text-primary">Te Deben</h3>
                        <div className="space-y-2">
                            {oweYouList.length > 0 ? oweYouList : <p className="text-xs text-muted-foreground p-2">Nadie te debe en este grupo.</p>}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {settlementInfo && user && userProfile && (
                <SettleDebtDialog
                    open={!!settlementInfo}
                    onOpenChange={() => setSettlementInfo(null)}
                    group={group}
                    fromUser={{ userId: user.uid, name: userProfile?.nombre || userProfile?.email || 'Tú' }}
                    toUser={settlementInfo.toUser}
                    amount={settlementInfo.amount}
                />
            )}
        </>
    );
}
