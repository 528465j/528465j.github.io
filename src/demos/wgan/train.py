import torch
from torch import nn


def slope_penalty(
    critic: nn.Module, real: torch.Tensor, made: torch.Tensor
) -> torch.Tensor:
    """How far the critic's slope is from 1, at random points
    between the real ones and the made ones."""
    mix = torch.rand(len(real), 1)
    between = (mix * real + (1 - mix) * made).requires_grad_(True)
    (slope,) = torch.autograd.grad(
        critic(between).sum(), between, create_graph=True
    )
    return ((slope.norm(2, dim=1) - 1) ** 2).mean()


def descend(loss: torch.Tensor, optimiser: torch.optim.Adam) -> None:
    optimiser.zero_grad()
    loss.backward()
    optimiser.step()


def wasserstein_step(
    generator, critic, learn_generator, learn_critic,
    draw_real, draw_noise, penalty=0.1, critic_steps=5,
) -> None:
    # The critic learns to score real points high and made ones low.
    for _ in range(critic_steps):
        real, made = draw_real(), generator(draw_noise()).detach()
        gap = critic(real).mean() - critic(made).mean()
        slope = slope_penalty(critic, real, made)
        descend(penalty * slope - gap, learn_critic)
    # Then the generator moves its points to where the critic scores high.
    descend(-critic(generator(draw_noise())).mean(), learn_generator)


def plain_step(
    generator, critic, learn_generator, learn_critic, draw_real, draw_noise
) -> None:
    # The critic answers yes or no: is this point real?
    ask = nn.functional.binary_cross_entropy_with_logits
    yes, no = critic(draw_real()), critic(generator(draw_noise()).detach())
    wrong = ask(yes, torch.ones_like(yes)) + ask(no, torch.zeros_like(no))
    descend(wrong, learn_critic)
    fooled = critic(generator(draw_noise()))
    descend(ask(fooled, torch.ones_like(fooled)), learn_generator)
